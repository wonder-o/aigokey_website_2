"""Import the four author-provided manuscripts into the website.

Run from the website root with Python 3.10+. Install dependencies with
`python -m pip install -r scripts/requirements-skill-manuals.txt`.
The source root contains the sibling agk2fashion, agk2merch, agk2desking
and agk2k12 projects. Node uses the website's existing markdown-it package.
"""

import argparse
import hashlib
import html
import json
import re
import subprocess
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString
from docx import Document

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--source-root', type=Path, default=Path('..'))
args = parser.parse_args()
OUTPUT = Path('src/data/skill-manuals')
OUTPUT.mkdir(parents=True, exist_ok=True)


def soup(value):
    return BeautifulSoup(value, 'html.parser')


def inner(node):
    return ''.join(str(child) for child in node.contents)


def section(id, title, body, category='阅读指南'):
    return dict(id=id, title=title, category=category, html=body)


def normalize(sections):
    titles = {int(s['id'][1:]): s['title'] for s in sections if re.fullmatch(r'p\d+', s['id'])}

    def reference(match):
        first, last = int(match[1]), match[2]
        numbers = [first] if not last else [first, int(last)]
        return '至'.join('<a href="#p%d">%s</a>' % (n, html.escape(titles[n])) for n in numbers) if all(n in titles for n in numbers) else match[0]

    for sec in sections:
        doc = soup(sec['html'])
        for card in doc.select('.card'):
            prompt = card.select_one('blockquote')
            old_button = card.select_one('button.copy')
            if prompt and old_button:
                wrapper = doc.new_tag('div', attrs={'class': 'copy-block'})
                prompt.wrap(wrapper)
                prompt['data-copy-text'] = ''
                button = doc.new_tag('button', attrs={'class': 'manual-copy', 'type': 'button', 'data-copy': '', 'aria-label': '复制本段指令'})
                button.string = '复制指令'
                wrapper.insert(0, button)
                old_button.decompose()
        for el in doc.select('script, style, button:not(.manual-copy), footer, .top'):
            el.decompose()
        for el in doc.select('details'):
            for summary in el.select('summary'):
                summary.decompose()
            el.unwrap()
        for text in list(doc.find_all(string=True)):
            if text.parent.name in ('code', 'pre', 'svg', 'text'):
                continue
            value = str(text)
            value = re.sub(r'第\s*(\d+)\s*(?:[至到–—-]\s*(\d+)\s*)?页', reference, value)
            value = value.replace('本手册末页', '“管理员附页”章节')
            if value != str(text):
                text.replace_with(soup(value))
        for el in doc.find_all(True):
            for attr in list(el.attrs):
                if attr.startswith('on') or attr in ('style', 'contenteditable', 'data-group', 'data-cat', 'data-kind'):
                    del el[attr]
        for el in doc.select('table'):
            wrapper = doc.new_tag('div', attrs={'class': 'table-scroll', 'tabindex': '0', 'role': 'region', 'aria-label': '表格，可横向滚动'})
            el.wrap(wrapper)
        for el in doc.select('code'):
            if not el.find_parent('pre') and (el.parent == doc or el.parent.name == 'div'):
                pre = doc.new_tag('pre')
                for br in el.find_all('br'):
                    br.replace_with('\n')
                el.wrap(pre)
        for el in list(doc.select('.prompt, .sample, pre, blockquote')):
            if el.find_parent(class_='copy-block'):
                continue
            wrapper = doc.new_tag('div', attrs={'class': 'copy-block'})
            el.wrap(wrapper)
            el['data-copy-text'] = ''
            button = doc.new_tag('button', attrs={'class': 'manual-copy', 'type': 'button', 'data-copy': '', 'aria-label': '复制本段指令'})
            button.string = '复制指令'
            wrapper.insert(0, button)
        for svg in doc.select('svg[viewbox]'):
            svg['viewBox'] = svg['viewbox']
            del svg['viewbox']
        sec['html'] = str(doc)
        sec['text'] = doc.get_text(' ', strip=True)
        sec['copyCount'] = len(doc.select('[data-copy]'))
    return sections


def fashion(root):
    source = next((root / 'output').glob('*.html'))
    main = soup(source.read_text(encoding='utf-8')).main
    result = []
    for el in main.find_all('section', recursive=False):
        heading = el.find(['h1', 'h2'])
        title = heading.get_text('', strip=True)
        heading.decompose()
        if el['id'] == 'p1':
            title = '手册导读'
            el.select_one('.brand').decompose()
        for em in el.select('.directory em, .jumps em'):
            em.decompose()
        result.append(section(el['id'], title, inner(el), el.get('data-group', '阅读指南')))
    assert len(main.select('.prompt')) == 112
    return source, result


def desking(root):
    source = next((root / 'output').glob('*.docx'))
    doc = Document(source)
    result = [section('p1', '阅读与任务导航', '')]
    count = 1
    index = {2: '首次使用与素材准备', 4: '三个完整案例', 7: '销售与客户沟通', 9: '空间方案', 15: '产品研发与改图', 18: '投标与渠道', 20: '电商与内容运营', 23: '视频与动图', 25: '外贸与交付', 28: '控制成本与排错', 31: '管理员安装'}
    category = '阅读指南'
    for p in doc.paragraphs:
        text, style = p.text.strip(), p.style.name
        if not text or style == 'Title':
            continue
        if style == 'Label':
            category = re.sub(r'\s*/.*|\s*返回目录.*', '', text).strip()
            continue
        if style == 'Idx':
            n = int(text[:2])
            body = '<p><a href="#p%d">%s</a></p>' % (n, html.escape(re.sub(r'^\d+\s*', '', text)))
        elif style == 'Heading 1':
            count += 1
            result.append(section('p' + str(count), text, '', category))
            continue
        else:
            tag = 'h3' if style == 'Heading 2' and count > 1 else 'h4' if style == 'Heading 2' else 'p'
            klass = 'check' if style == 'Note' else 'note' if style == 'Summary' else 'lead' if style in ('Lead', 'Hero') else ''
            if text.startswith('$agk2desking'):
                klass = 'prompt'
            body = '<pre><code>%s</code></pre>' % html.escape(text) if style == 'Cmd' else '<%s class="%s">%s</%s>' % (tag, klass, html.escape(text), tag)
        result[-1]['html'] += body
    assert count == 31
    assert sum(p.style.name == 'Note' for p in doc.paragraphs) == 84
    return source, result


def k12(root):
    source = next((root / 'output').glob('*.html'))
    main = soup(source.read_text(encoding='utf-8')).main
    result = [section('intro', '开始阅读', str(main.select_one('.subtitle')) + str(main.select_one('.lead')))]
    for el in main.select_one('.intro').children:
        if not getattr(el, 'name', None):
            continue
        if el.name == 'h2':
            result.append(section('intro-' + str(len(result)), el.get_text(strip=True), ''))
        else:
            result[-1]['html'] += str(el)
    for i, group in enumerate(main.select('.group')):
        category = group.h2.get_text(strip=True)
        title = group.select_one('.groupdesc').get_text().split('|')[0]
        group.h2.decompose()
        result.append(section('topic-' + str(i + 1), title, inner(group), category))
    result[-1]['html'] += str(main.select_one('.foot'))
    assert len(main.select('.card')) == 149
    return source, result


def merch(root):
    source = next((root / 'output').rglob('*.md'))
    content = source.read_text(encoding='utf-8')
    # Use the exact same Markdown renderer installed for the website.
    js = "import MarkdownIt from 'markdown-it';let s='';for await (const c of process.stdin)s+=c;process.stdout.write(new MarkdownIt({html:false,linkify:true}).render(s))"
    process = subprocess.run(['node', '--input-type=module', '-e', js], input=content, encoding='utf-8', capture_output=True, check=True)
    doc = soup(process.stdout)
    doc.h1.decompose()
    result = [section('intro', '手册导读', '')]
    for el in list(doc.children):
        if not getattr(el, 'name', None):
            continue
        if el.name == 'h2':
            if len(result) == 1 and not result[0]['html']:
                el.name = 'p'
            else:
                result.append(section('chapter-' + str(len(result)), el.get_text(strip=True), '', '使用方法'))
                continue
        result[-1]['html'] += str(el)
    return source, result


metadata = {
    'fashion': ('服装行业使用手册', '从一张样衣照到上新短片。包含八套分步工作流、112 条指令，以及素材准备、安装配置和交付检查。'),
    'merch': ('文创行业使用手册', '面向文创品牌、博物馆、非遗团队与设计工作室。完整收录产品设计、包装、展览与文旅内容的操作示例。'),
    'desking': ('办公家具行业使用手册', '从客户发来的第一张照片到交付后的回访。覆盖销售、空间设计、产品运营、84 条场景指令与管理员安装。'),
    'k12': ('K12 教育工作场景使用手册', '供中小学教师、教研与学校支持人员使用。149 条场景指令涵盖备课、学科教学、班级工作、校园沟通与核对要求。'),
}

for slug, importer in [('fashion', fashion), ('merch', merch), ('desking', desking), ('k12', k12)]:
    source, sections = importer(args.source_root / ('agk2' + slug))
    title, description = metadata[slug]
    result = dict(slug=slug, skill='agk2' + slug, title=title, description=description, source=dict(file=source.name, sha256=hashlib.sha256(source.read_bytes()).hexdigest()), sections=normalize(sections))
    (OUTPUT / (slug + '.json')).write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(slug, len(sections), 'sections,', sum(s['copyCount'] for s in sections), 'copyable blocks')
