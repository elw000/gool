import jsPDF from 'jspdf'

/**
 * Helper: Create a combined canvas with Field + Session Details
 */
const createCombinedCanvas = async (stage, sessionDetails) => {
  const pixelRatio = 2
  const dataURL = stage.toDataURL({
    pixelRatio: pixelRatio,
    mimeType: 'image/png'
  })

  return new Promise((resolve) => {
    const img = new Image()
    img.src = dataURL
    img.onload = () => {
      const canvasWidth = img.width
      const basePadding = 40

      // Estimate height (simplified)
      const footerHeight = 2000 // Increased for safety
      const canvasHeight = img.height + footerHeight

      const canvas = document.createElement('canvas')
      canvas.width = canvasWidth
      canvas.height = canvasHeight
      const ctx = canvas.getContext('2d')

      // Fill white background
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvasWidth, canvasHeight)

      // Draw Field Image
      ctx.drawImage(img, 0, 0)

      // If no details, just return field with white bg (or crop?) 
      // But this function implies we want details.
      if (!sessionDetails) {
        // crop to image height
        const cropped = document.createElement('canvas')
        cropped.width = canvasWidth
        cropped.height = img.height
        const cctx = cropped.getContext('2d')
        cctx.drawImage(canvas, 0, 0)
        resolve(cropped)
        return
      }

      // Drawing Config
      ctx.direction = 'rtl'
      ctx.textAlign = 'right'
      let currentY = img.height + 60
      const textX = canvasWidth - basePadding
      const contentWidth = canvasWidth - (basePadding * 2)

      // Helper: Draw Text with Wrap
      const drawSection = (label, content, fontSizeHeader = '50px', fontSizeBody = '35px') => {
        // Draw Header
        ctx.font = `bold ${fontSizeHeader} Arial`
        ctx.fillStyle = '#111827' // Gray-900
        ctx.fillText(label, textX, currentY)
        currentY += 90 // Spacing after header

        // Draw Content
        if (!content) {
          currentY += 40
          return;
        }

        ctx.font = `${fontSizeBody} Arial`
        ctx.fillStyle = '#374151' // Gray-700

        const lineHeight = 60
        const words = content.split(' ')
        let line = ''

        for (let n = 0; n < words.length; n++) {
          const testLine = line + words[n] + ' '
          const metrics = ctx.measureText(testLine)
          const testWidth = metrics.width
          if (testWidth > contentWidth && n > 0) {
            ctx.fillText(line, textX, currentY)
            line = words[n] + ' '
            currentY += lineHeight
          }
          else {
            line = testLine
          }
        }
        ctx.fillText(line, textX, currentY)
        currentY += lineHeight + 100 // Spacing after section
      }

      // 1. Meta Data (Time & GK Count) - Top of footer
      ctx.font = 'bold 40px Arial'
      ctx.fillStyle = '#1f2937'

      // Draw Time
      const timeText = `الزمن: ${sessionDetails.time || '-'}`
      ctx.fillText(timeText, textX, currentY)

      // Draw GK Count
      const gkText = `عدد الحراس: ${sessionDetails.gkCount || '-'}`
      const gkMetrics = ctx.measureText(timeText)
      ctx.fillText(gkText, textX - gkMetrics.width - 200, currentY)

      currentY += 150 // Spacing after meta

      // Divider
      ctx.beginPath();
      ctx.moveTo(basePadding, currentY - 75);
      ctx.lineTo(canvasWidth - basePadding, currentY - 75);
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 2. Sections (Stacked)
      drawSection('الإحماء (Warm-up)', sessionDetails.warmup)

      // Divider
      ctx.beginPath();
      ctx.moveTo(basePadding, currentY - 50);
      ctx.lineTo(canvasWidth - basePadding, currentY - 50);
      ctx.strokeStyle = '#e5e7eb';
      ctx.stroke();
      currentY += 50

      drawSection('التمهيد (Preparation)', sessionDetails.preparation)

      // Divider
      ctx.beginPath();
      ctx.moveTo(basePadding, currentY - 50);
      ctx.lineTo(canvasWidth - basePadding, currentY - 50);
      ctx.strokeStyle = '#e5e7eb';
      ctx.stroke();
      currentY += 50

      drawSection('الجزء الرئيسية (Main Part)', sessionDetails.main)

      // Crop to actual content
      const finalCanvas = document.createElement('canvas')
      finalCanvas.width = canvasWidth
      finalCanvas.height = currentY + 100
      const fctx = finalCanvas.getContext('2d')
      fctx.fillStyle = '#ffffff'
      fctx.fillRect(0, 0, finalCanvas.width, finalCanvas.height)
      fctx.drawImage(canvas, 0, 0)

      resolve(finalCanvas)
    }
  })
}

/**
 * Export canvas as PNG
 */
export const exportCanvasAsPNG = async (stage, filename = 'goalkeeper-training.png', sessionDetails = null) => {
  if (!stage) return

  // If no details, simple export (Field Only)
  if (!sessionDetails) {
    const dataURL = stage.toDataURL({
      pixelRatio: 2,
      mimeType: 'image/png'
    })
    const link = document.createElement('a')
    link.download = filename
    link.href = dataURL
    link.click()
    return
  }

  // If details, use combined canvas
  const canvas = await createCombinedCanvas(stage, sessionDetails)
  const link = document.createElement('a')
  link.download = filename
  link.href = canvas.toDataURL('image/png')
  link.click()
}

/**
 * Export canvas as PDF with logo and exercise name
 */
export const exportCanvasAsPDF = async (stage, exerciseName = 'تمرين جديد', sessionDetails = null) => {
  if (!stage) return

  // Generate combined image (Field + Text) to avoid Font issues in PDF
  const canvas = await createCombinedCanvas(stage, sessionDetails)
  const imgData = canvas.toDataURL('image/png')

  // Calculate PDF dimensions
  // A4 Landscape: 297mm x 210mm
  const pdf = new jsPDF('p', 'mm', 'a4') // Portrait might be better for long list?
  // Let's stick to Portrait for vertical scrolling content
  const pageWidth = pdf.internal.pageSize.getWidth()
  const pageHeight = pdf.internal.pageSize.getHeight()

  const imgProps = pdf.getImageProperties(imgData)
  const pdfImgHeight = (imgProps.height * pageWidth) / imgProps.width

  // If it fits on one page
  if (pdfImgHeight <= pageHeight) {
    pdf.addImage(imgData, 'PNG', 0, 0, pageWidth, pdfImgHeight)
  } else {
    // Multi-page approach or just scale to distinct pages?
    // Simple approach: Add image. If it's too long, PDF usually clips.
    // Better: Split?
    // Since we just want "Export", let's try to fit it on a long page or A3?
    // Or just standard A4 resizing?

    // Let's try wrapping:
    // Actually, standard practice for "One Big Image" is just one big page or fit to width.
    // If it's very long, creating a custom page size is best.
    const customPdf = new jsPDF({
      orientation: 'p',
      unit: 'mm',
      format: [pageWidth, (imgProps.height * pageWidth) / imgProps.width] // Match aspect ratio
    })
    customPdf.addImage(imgData, 'PNG', 0, 0, pageWidth, (imgProps.height * pageWidth) / imgProps.width)
    customPdf.save(`${exerciseName || 'goalkeeper-training'}.pdf`)
    return
  }

  pdf.save(`${exerciseName || 'goalkeeper-training'}.pdf`)
}

