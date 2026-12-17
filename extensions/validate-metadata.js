'use strict'

module.exports.register = function () {
    const logger = this.getLogger('validate-metadata')

    const isStrict = process.env.CI === 'true' || process.env.STRICT_METADATA === 'true'

    this.on('documentsConverted', ({ contentCatalog }) => {
        const pages = contentCatalog.getPages((page) => page.out)
        let hasErrors = false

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
                hasErrors = true
                const { module: mod, relative } = page.src
                const resourceId = mod === 'ROOT' ? relative : `${mod}:${relative}`

                if (isStrict) {
                    logger.error(`[${resourceId}] Missing required metadata: ${missing.join(', ')}`)
                } else {
                    logger.warn(`[${resourceId}] Missing required metadata: ${missing.join(', ')}`)
                }
            }

        })

        if (hasErrors && isStrict) {
            throw new Error('Metadata validation failed. Fix the missing attributes listed above.')
        }
    })
}