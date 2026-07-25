import fs from "fs";
import path from "path";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { exec } from "child_process";
import { pool } from "../config/db.js";
import os from "os";
import { spawn } from "child_process";

const uploadsDir = path.resolve("uploads");

const asegurarUploads = () => {
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
  }
};

const buscarLibreOffice = () => {
  const posiblesRutas = [
    process.env.LIBREOFFICE_PATH,
    "C:\\Program Files\\LibreOffice\\program\\soffice.exe",
    "C:\\Program Files (x86)\\LibreOffice\\program\\soffice.exe",
    "C:\\Program Files\\OpenOffice 4\\program\\soffice.exe",
    "C:\\Program Files (x86)\\OpenOffice 4\\program\\soffice.exe"
  ].filter(Boolean);

  return posiblesRutas.find((ruta) => fs.existsSync(ruta));
};

// =======================================
// SUBIR PLANTILLA
// =======================================
export const subirPlantilla = async (req, res) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        msg: "No se subió ningún archivo"
      });
    }

    // eliminar plantilla anterior
    await pool.query("DELETE FROM plantillas");

    // guardar nueva ruta
    await pool.query(
      "INSERT INTO plantillas (ruta) VALUES ($1)",
      [file.path]
    );

    res.json({
      msg: "Plantilla subida correctamente"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      msg: "Error al subir plantilla"
    });
  }
};


// =======================================
// OBTENER PLANTILLA
// =======================================
export const obtenerPlantilla = async () => {
  const result = await pool.query(
    "SELECT ruta FROM plantillas LIMIT 1"
  );

  if (result.rows.length === 0) {
    throw new Error("No hay plantilla disponible");
  }

  return result.rows[0].ruta;
};

// CONVERTIR PDF
function convertirPDF(rutaSalida) {
  return new Promise((resolve, reject) => {
    const libreOfficePath = buscarLibreOffice();

    if (!libreOfficePath) {
      return resolve(null);
    }

    const libre = spawn(
      libreOfficePath,
      [
        "--headless",
        "--invisible",
        "--nologo",
        "--nofirststartwizard",
        "--convert-to",
        "pdf",
        "--outdir",
        uploadsDir,
        rutaSalida
      ]
    );

    let stderr = "";

    libre.stderr.on("data", (data) => {
      stderr += data.toString();
    });

    libre.on("close", (code) => {
      if (code !== 0) {
        return reject(new Error(stderr || "Error LibreOffice"));
      }
      resolve(rutaSalida.replace(".docx", ".pdf"));
    });
  });
}


// =======================================
// GENERAR REPORTE (PRÉSTAMO / DEVOLUCIÓN)
// =======================================
export const generarReporte = async (req, res) => {
  try {
    const { asignacion_id, tipo, nota } = req.body;

    // ============================
    // DATOS DE ASIGNACIÓN
    // ============================
    const asignacion = await pool.query(`
      SELECT 
        a.id,
        a.fecha,
        a.estado,
        a.folio,
        a.anio,
        t.nombre AS trabajador,
        t.puesto AS puesto_trabajador,
        COALESCE(j.nombre, 'Sin jefe') AS jefe,
        COALESCE(j.puesto, 'Sin puesto') AS puesto_jefe,
        COALESCE(z.nombre, 'Sin zona') AS zona_jefe
      FROM asignaciones a
      JOIN usuarios t ON a.trabajador_id = t.id
      LEFT JOIN usuarios j ON a.jefe_id = j.id
      LEFT JOIN zonas z ON j.zona_id = z.id
      WHERE a.id = $1
    `, [asignacion_id]);

    if (asignacion.rows.length === 0) {
      return res.status(404).json({
        msg: "Asignación no encontrada"
      });
    }

    const data = asignacion.rows[0];

    // ============================
    // HERRAMIENTAS
    // ============================
    const herramientas = await pool.query(`
      SELECT h.nombre,
      h.descripcion,
      ah.cantidad
      FROM asignacion_herramientas ah
      JOIN herramientas h ON ah.herramienta_id = h.id
      WHERE ah.asignacion_id = $1
    `, [asignacion_id]);

    const listaHerramientas = herramientas.rows.map(h => ({
      nombre: h.nombre,
      descripcion: h.descripcion || "",
      cantidad: h.cantidad
    }));

    // ============================
    // PLANTILLA
    // ============================
    const rutaPlantilla = await obtenerPlantilla();

    const contenido = fs.readFileSync(
      path.resolve(rutaPlantilla),
      "binary"
    );

    const zip = new PizZip(contenido);

    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true
    });

    console.log("DATA REPORTE:", data);
    console.log(data.zona_jefe);

    const folio = Number(data.folio) || 1;
    const anio = Number(data.anio) || new Date().getFullYear();

    const numeroDocumento = `${String(folio).padStart(3, "0")}/${anio}`;

    // ============================
    // DATOS PARA DOC
    // ============================
    doc.render({
      trabajador: data.trabajador,
      puesto_trabajador: data.puesto_trabajador,
      jefe: data.jefe,
      puesto_jefe: data.puesto_jefe,
      zona_jefe: data.zona_jefe,
      numero_de_documento: numeroDocumento,
      fecha: new Date(data.fecha).toLocaleDateString("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric"
      }),
      herramientas: listaHerramientas,
      estado: tipo === "prestamo" ? "PRESTADO" : "ENTREGADO",
      nota: nota || "",
      mostrar_nota: !!nota
    });
    //doc.render();

    const buffer = doc.getZip().generate({
      type: "nodebuffer"
    });

    // ============================
    // GUARDAR ARCHIVO
    // ============================
    asegurarUploads();

    const nombreArchivo = `reporte_${tipo}_${asignacion_id}.docx`;
    const rutaSalida = path.join(uploadsDir, nombreArchivo);

    fs.writeFileSync(rutaSalida, buffer);

    // convertir a PDF
    const rutaPDF = rutaSalida.replace(".docx", ".pdf");

    const pdfGenerado = await convertirPDF(rutaSalida);
    let rutaDescarga = rutaSalida;

    console.log("Esperando PDF...");

    for (let i = 0; i < 10; i++) {
      if (fs.existsSync(rutaPDF)) break;
      await new Promise(r => setTimeout(r, 300));
    }

    if (pdfGenerado && !fs.existsSync(rutaPDF)) {
      throw new Error("LibreOffice no generó el PDF");
    }

    if (pdfGenerado && fs.existsSync(rutaPDF)) {
      rutaDescarga = rutaPDF;
    } else if (!pdfGenerado) {
      console.warn(
        "LibreOffice no está instalado. Se entregará el reporte en DOCX."
      );
    }

    const nombrePDF = path.basename(rutaDescarga);

    console.log("Reporte generado:", nombrePDF);
    console.log("ID asignación:", asignacion_id);

    const result = await pool.query(
      `UPDATE asignaciones SET reporte_pdf = $1 WHERE id = $2`,
      [nombrePDF, asignacion_id]
    );

    console.log("FILAS ACTUALIZADAS:", result.rowCount);

    if (result.rowCount === 0) {
      console.log("⚠️ No se actualizó ninguna fila");
    }

    // esperar a que se genere el archivo
    //await new Promise(r => setTimeout(r, 50));

    /*if (!fs.existsSync(rutaPDF)) {
      throw new Error("No se generó el PDF");
    }*/

    // descargar PDF
    res.download(rutaDescarga);

    // (opcional) borrar el docx
    if (rutaDescarga !== rutaSalida) {
      fs.unlinkSync(rutaSalida);
    }

  } catch (error) {
    console.error("ERROR REPORTE:", error);
    res.status(500).json({
      msg: error.message
    });
  }
};


// =======================================
// GENERAR REPORTE SOLO Y GUARDAR (SIN DESCARGAR)
// =======================================
export const generarReporteInterno = async ({
  asignacion_id,
  tipo,
  nota
}) => {
  try {
    const asignacion = await pool.query(`
      SELECT 
        a.id,
        a.fecha,
        a.estado,
        a.folio,
        a.anio,
        t.nombre AS trabajador,
        t.puesto AS puesto_trabajador,
        COALESCE(j.nombre, 'Sin jefe') AS jefe,
        COALESCE(j.puesto, 'Sin puesto') AS puesto_jefe,
        COALESCE(z.nombre, 'Sin zona') AS zona_jefe
      FROM asignaciones a
      JOIN usuarios t ON a.trabajador_id = t.id
      LEFT JOIN usuarios j ON a.jefe_id = j.id
      LEFT JOIN zonas z ON j.zona_id = z.id
      WHERE a.id = $1
    `, [asignacion_id]);

    if (asignacion.rows.length === 0) {
      throw new Error("Asignación no encontrada");
    }

    const data = asignacion.rows[0];

    const herramientas = await pool.query(`
      SELECT h.nombre,
      h.descripcion,
      ah.cantidad
      FROM asignacion_herramientas ah
      JOIN herramientas h ON ah.herramienta_id = h.id
      WHERE ah.asignacion_id = $1
    `, [asignacion_id]);

    const listaHerramientas = herramientas.rows.map(h => ({
      nombre: h.nombre,
      descripcion: h.descripcion || "",
      cantidad: h.cantidad
    }));

    const rutaPlantilla = await obtenerPlantilla();

    const contenido = fs.readFileSync(
      path.resolve(rutaPlantilla),
      "binary"
    );

    const zip = new PizZip(contenido);

    const doc = new Docxtemplater(zip, {
      paragraphLoop: true,
      linebreaks: true
    });

    console.log("DATA REPORTE:", data);
    console.log(data.zona_jefe);

    const folio = Number(data.folio) || 1;
    const anio = Number(data.anio) || new Date().getFullYear();

    const numeroDocumento = `${String(folio).padStart(3, "0")}/${anio}`;

    doc.render({
      trabajador: data.trabajador,
      puesto_trabajador: data.puesto_trabajador,
      jefe: data.jefe,
      puesto_jefe: data.puesto_jefe,
      zona_jefe: data.zona_jefe, // zona: data.zona,
      numero_de_documento: numeroDocumento,
      fecha: new Date(data.fecha).toLocaleDateString("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric"
      }),
      herramientas: listaHerramientas,
      estado: tipo === "prestamo" ? "PRESTADO" : "ENTREGADO",
      nota: nota || "",
      mostrar_nota: !!nota
    });

    //doc.render();

    const buffer = doc.getZip().generate({
      type: "nodebuffer"
    });

    const nombreArchivo = `reporte_${tipo}_${asignacion_id}.docx`;
    const rutaSalida = path.resolve(`uploads/${nombreArchivo}`);

    fs.writeFileSync(rutaSalida, buffer);

    const rutaPDF = rutaSalida.replace(".docx", ".pdf");

    const comando =
      `"C:\\Program Files\\LibreOffice\\program\\soffice.exe" ` +
      `--headless --invisible --nologo --nofirststartwizard ` +
      `--convert-to pdf --outdir "${path.resolve("uploads")}" "${rutaSalida}"`;

    await new Promise((resolve, reject) => {
      exec(comando, (error, stdout, stderr) => {
        console.log("CMD:", comando);
        console.log("STDOUT:", stdout);
        console.log("STDERR:", stderr);

        if (error) return reject(error);
        resolve();
      });
    });

    return rutaPDF;

  } catch (error) {
    console.error(error);
    throw error;
  }
};


// =======================================
// LISTAR REPORTES GENERADOS
// =======================================
export const listarReportes = async (req, res) => {
  try {
    const archivos = fs.readdirSync("uploads");

    const reportes = archivos
      .filter(f => f.startsWith("reporte"))
      .map(f => ({
        nombre: f,
        url: `/uploads/${f}`
      }));

    res.json(reportes);

  } catch (error) {
    res.status(500).json({
      msg: "Error listando reportes"
    });
  }
};
