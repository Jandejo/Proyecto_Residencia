import puppeteer from "puppeteer";

export async function generarPDF(html, outputPath) {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();

  await page.setContent(html, { waitUntil: "networkidle0" });
  await page.pdf({ path: outputPath, format: "A4" });

  await browser.close();
}
