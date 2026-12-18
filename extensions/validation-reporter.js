'use strict'
const fs = require('fs')

const JSON_FILE = 'validation-errors.json'
const MD_FILE = 'validation-errors.md'
const ICONS = { Metadata: '🏷️', Images: '🖼️', Links: '🔗' }

function recordError(category, resourceId, issue, detail) {
  let report = {}
  if (fs.existsSync(JSON_FILE)) {
    try {
      report = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'))
    } catch {
      report = {}
    }
  }

  if (!report[category]) {
    report[category] = []
  }

  report[category].push({ resourceId, issue, detail })
  fs.writeFileSync(JSON_FILE, JSON.stringify(report, null, 2))
  writeMarkdownReport(report)
}

function writeMarkdownReport(report) {
  const categories = Object.keys(report)
  const totalErrors = categories.reduce((sum, cat) => sum + report[cat].length, 0)

  let md = `## ❌ Documentation Validation Failed (${totalErrors} ${totalErrors === 1 ? 'issue' : 'issues'})\n\n`
  md += `Please resolve the following issues before merging:\n\n`

  for (const category of categories) {
    const items = report[category]
    const icon = ICONS[category] || '⚠️'
    md += `<details open>\n<summary><strong>${icon} ${category} (${items.length})</strong></summary>\n\n`
    md += `| Page | Issue | Details |\n`
    md += `| :--- | :--- | :--- |\n`

    for (const { resourceId, issue, detail } of items) {
      const safeDetail = detail.replace(/\|/g, '\\|')
      md += `| \`${resourceId}\` | ${issue} | ${safeDetail} |\n`
    }
    md += `\n</details>\n\n`
  }

  fs.writeFileSync(MD_FILE, md.trim())
}

module.exports = { recordError }
