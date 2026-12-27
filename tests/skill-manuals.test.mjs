import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

const counts = { fashion: [32, 116], merch: [9, 19], desking: [31, 110], k12: [39, 151] }
const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8')

for (const [slug, [sectionCount, copyCount]] of Object.entries(counts)) {
  test(slug + ' contains the complete imported manual with working internal references', () => {
    const manual = JSON.parse(read('src/data/skill-manuals/' + slug + '.json'))
    assert.equal(manual.slug, slug)
    assert.equal(manual.sections.length, sectionCount)
    assert.equal(manual.sections.reduce((n, section) => n + section.copyCount, 0), copyCount)
    assert.match(manual.source.sha256, /^[a-f0-9]{64}$/)
    const ids = new Set(manual.sections.map((section) => section.id))
    assert.equal(ids.size, sectionCount)
    for (const section of manual.sections) {
      assert.ok(section.title && section.text && section.html)
      assert.doesNotMatch(section.html, /<(script|iframe|embed|object|h1)\b|\bonclick=/i)
      assert.equal([...section.html.matchAll(/data-copy=""/g)].length, section.copyCount)
      for (const match of section.html.matchAll(/<a[^>]+href="#([^"]+)"/g)) assert.ok(ids.has(match[1]), match[1])
    }
    const body = manual.sections.map((section) => section.html).join('')
    if (slug === 'fashion') assert.equal([...body.matchAll(/class="prompt"/g)].length, 112)
    if (slug === 'k12') assert.equal([...body.matchAll(/class="card"/g)].length, 149)
    if (slug === 'k12') assert.equal([...body.matchAll(/aria-label="复制本段指令"/g)].length, 151)
    if (slug === 'desking') assert.equal([...body.matchAll(/class="check"/g)].length, 84)
    if (slug === 'merch') assert.equal([...body.matchAll(/<h3>\d+\./g)].length, 14)
  })
}

test('all four Skill pages open their corresponding Web manual', () => {
  const router = read('src/router/index.ts')
  const shared = read('src/components/IndustrySkillPage.vue')
  assert.match(shared, /<router-link[^>]*:to="page.manualPath"[^>]*>打开使用手册/)
  assert.doesNotMatch(shared, /打开 PDF|manualFile|\.pdf/)
  for (const slug of Object.keys(counts)) {
    const name = slug === 'k12' ? 'K12' : slug[0].toUpperCase() + slug.slice(1)
    assert.ok(router.includes("path: '/" + slug + "-skill/manual/'"))
    assert.ok(read('src/views/' + name + 'SkillView.vue').includes("manualPath: '/" + slug + "-skill/manual/'"))
    assert.ok(read('src/views/' + name + 'ManualView.vue').includes('skill-manuals/' + slug + '.json'))
  }
})


