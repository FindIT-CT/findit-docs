'use strict'
const fs = require('fs')

module.exports.register = function () {
    const logger = this.getLogger('validate-metadata')
    const isStrict = process.env.CI === 'true' || process.env.STRICT_METADATA === 'true'

    this.on('documentsConverted', ({ contentCatalog }) => {
        const pages = contentCatalog.getPages((page) => page.out)
        const errorLines = []

        pages.forEach((page) => {
            const attrs = page.asciidoc?.attributes || {}
            const missing = []

            if (!attrs.description || !attrs.description.trim()) {
                missing.push('description')
            }

            if (!attrs.keywords || !attrs.keywords.trim()) {
                missing.push('keywords')
            }

            if (missing.length > 0) {
                const { module: mod, relative } = page.src
                const resourceId = mod === 'ROOT' ? relative : `${mod}:${relative}`
                const message = `**[${resourceId}]** Missing required metadata: \`${missing.join(', ')}\``
                
                errorLines.push(`- ${message}`)

                if (isStrict) {
                    logger.error(`[${resourceId}] Missing required metadata: ${missing.join(', ')}`)
                } else {
                    logger.warn(`[${resourceId}] Missing required metadata: ${missing.join(', ')}`)
                }
            }
        })

        if (errorLines.length > 0) {
            fs.writeFileSync('validation-errors.md', errorLines.join('\n'))
            
            if (isStrict) {
                throw new Error('Metadata validation failed. Fix the missing attributes listed above.')
            }
        }
    })
}
