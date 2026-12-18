'use strict'
const path = require('path')
const { recordError } = require('./validation-reporter')

module.exports.register = function () {
  const logger = this.getLogger('validate-images')
  const isStrict = process.env.CI === 'true' || process.env.STRICT_IMAGES === 'true'
  let hasErrors = false

  this.on('documentsConverted', ({ contentCatalog }) => {
    const pages = contentCatalog.getPages((page) => page.out)

    pages.forEach((page) => {
      if (!page.contents) return
      const html = page.contents.toString()
      const imgRegex = /<img\b[^>]*>/gi
      let match

      while ((match = imgRegex.exec(html)) !== null) {
        const imgTag = match[0]
        const missing = []

        const srcMatch = imgTag.match(/\bsrc=["']([^"']*)["']/i)
        const imgSrc = srcMatch ? srcMatch[1] : 'unknown-image'

        const altMatch = imgTag.match(/\balt=["']([^"']*)["']/i)
        const altText = altMatch ? altMatch[1].trim() : ''

        const rawFilename = path.basename(imgSrc, path.extname(imgSrc))
        const defaultAlt = rawFilename.replace(/[-_]/g, ' ')

        if (!altText || altText.toLowerCase() === defaultAlt.toLowerCase()) {
          missing.push('alt text')
        }

        const afterImg = html.slice(match.index + imgTag.length, match.index + imgTag.length + 300)
        const hasCaption =
          /<\/div>\s*<div class="title">[\s\S]*?<\/div>/i.test(afterImg) ||
          /<figcaption>[\s\S]*?<\/figcaption>/i.test(afterImg)

        if (!hasCaption) {
          missing.push('caption')
        }

        if (missing.length > 0) {
          hasErrors = true
          const { module: mod, relative } = page.src
          const resourceId = mod === 'ROOT' ? relative : `${mod}:${relative}`

          recordError('Images', resourceId, `Missing ${missing.join(' & ')}`, `\`${imgSrc}\``)

          const logMsg = `[${resourceId}] Image (${imgSrc}) is missing: ${missing.join(', ')}`
          isStrict ? logger.error(logMsg) : logger.warn(logMsg)
        }
      }
    })
  })

  this.on('beforePublish', () => {
    if (hasErrors && isStrict) {
      throw new Error('Image validation failed.')
    }
  })
}
