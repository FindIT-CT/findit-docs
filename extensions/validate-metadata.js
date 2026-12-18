'use strict'
const { recordError } = require('./validation-reporter')

module.exports.register = function () {
  const logger = this.getLogger('validate-metadata')
  const isStrict = process.env.CI === 'true' || process.env.STRICT_METADATA === 'true'
  let hasErrors = false

  this.on('documentsConverted', ({ contentCatalog }) => {
    const pages = contentCatalog.getPages((page) => page.out)

    pages.forEach((page) => {
      const attrs = page.asciidoc?.attributes || {}
      const missing = []

      if (!attrs.description || !attrs.description.trim()) missing.push('description')
      if (!attrs.keywords || !attrs.keywords.trim()) missing.push('keywords')

      if (missing.length > 0) {
        hasErrors = true
        const { module: mod, relative } = page.src
        const resourceId = mod === 'ROOT' ? relative : `${mod}:${relative}`
        const detail = missing.map((m) => `\`${m}\``).join(', ')

        recordError('Metadata', resourceId, 'Missing page attributes', detail)

        const logMsg = `[${resourceId}] Missing required metadata: ${missing.join(', ')}`
        isStrict ? logger.error(logMsg) : logger.warn(logMsg)
      }
    })
  })

  this.on('beforePublish', () => {
    if (hasErrors && isStrict) {
      throw new Error('Metadata validation failed.')
    }
  })
}
