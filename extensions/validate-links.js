'use strict'
const { recordError } = require('./validation-reporter')

module.exports.register = function () {
  const logger = this.getLogger('validate-links')
  const isStrict = process.env.CI === 'true' || process.env.STRICT_LINKS === 'true'
  let hasErrors = false

  this.on('documentsConverted', ({ contentCatalog }) => {
    const pages = contentCatalog.getPages((page) => page.out)

    pages.forEach((page) => {
      if (!page.contents) return
      const html = page.contents.toString()
      const { module: mod, relative } = page.src
      const resourceId = mod === 'ROOT' ? relative : `${mod}:${relative}`

      const pageIds = new Set()
      const idRegex = /\bid=["']([^"']+)["']/gi
      let idMatch
      while ((idMatch = idRegex.exec(html)) !== null) {
        pageIds.add(idMatch[1])
      }

      // 1. Unresolved xrefs / images
      const unresolvedRegex = /<(a|span)\b[^>]*class=["'][^"']*\bunresolved\b[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi
      let unresolvedMatch
      while ((unresolvedMatch = unresolvedRegex.exec(html)) !== null) {
        const tagType = unresolvedMatch[1].toLowerCase()
        const targetText = unresolvedMatch[2].replace(/<[^>]+>/g, '').trim()
        const issueType = tagType === 'span' ? 'Broken image' : 'Broken xref link'
        report(resourceId, issueType, `\`${targetText}\``)
      }

      // 2. Same-page #anchor links
      const anchorRegex = /<a\b[^>]*\bhref=["']#([^"']+)["'][^>]*>/gi
      let anchorMatch
      while ((anchorMatch = anchorRegex.exec(html)) !== null) {
        const anchor = anchorMatch[1]
        if (!pageIds.has(anchor)) {
          report(resourceId, 'Broken anchor link', `\`#${anchor}\``)
        }
      }

      // 3. External links without target="_blank"
      const externalLinkRegex = /<a\b[^>]*\bhref=["'](https?:\/\/[^"']+)["'][^>]*>/gi
      let extMatch
      while ((extMatch = externalLinkRegex.exec(html)) !== null) {
        const fullTag = extMatch[0]
        const url = extMatch[1]
        if (!/\btarget=["']_blank["']/i.test(fullTag)) {
          report(resourceId, 'Missing new-tab target (`^`)', `\`${url}\``)
        }
      }
    })

    function report(resourceId, issue, detail) {
      hasErrors = true
      recordError('Links', resourceId, issue, detail)
      const logMsg = `[${resourceId}] ${issue.replace(/`/g, '')}: ${detail.replace(/`/g, '')}`
      isStrict ? logger.error(logMsg) : logger.warn(logMsg)
    }
  })

  this.on('beforePublish', () => {
    if (hasErrors && isStrict) {
      throw new Error('Link and image validation failed.')
    }
  })
}
