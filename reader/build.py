"""Build the private reader from verified, locally held textbook pages. No network."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
import zipfile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
ROOM = ROOT / 'assets/images/room.png'
BOOKS = [
    dict(key='yw', code='1211001501261', subject='语文', total=130, contents=5),
    dict(key='sx', code='1221001501261', subject='数学', total=126, contents=6),
]


def engine():
    # Keep the original engine and geometry as the single source of truth.
    def section(script, start, end):
        data = (ROOT / 'src' / script).read_text(encoding='utf8')
        a = data.index(start)
        return data[a:data.index(end, a)]
    return '\n'.join([
        section('engine.js', 'const clamp=', 'function look('),
        section('engine.js', 'function prog(', 'const VS='),
        section('engine.js', 'function tex(', 'function texturePage('),
        section('book.js', 'function mesh(', 'function flat('),
        section('book.js', '// Arc-length', '// Real page edge'),
    ])


def pages(source):
    sums = (HERE / 'pages.sha256').read_text().splitlines()
    expected = {line.split()[1]:line.split()[0] for line in sums}
    if len(expected) != sum(b['total'] for b in BOOKS):
        raise ValueError('Incomplete checksum manifest')
    for b in BOOKS:
        for n in range(1, b['total'] + 1):
            name = f"{b['key']}/{n}.jpg"
            data = (source / name).read_bytes()
            if hashlib.sha256(data).hexdigest() != expected[name]:
                raise ValueError(f'Page does not match the source edition: {name}')
            yield name, data


def html(standalone):
    doc = (HERE / 'index.html').read_text()
    js = (HERE / 'reader.js').read_text()
    js = js.replace('/* BOOK_GEOMETRY */', engine()).replace('/* BOOKS */', json.dumps(BOOKS))
    doc = doc.replace('/* STYLE */', (HERE / 'reader.css').read_text()).replace('/* READER */', js)
    if standalone:
        doc = doc.replace('room.png', 'data:image/png;base64,' + base64.b64encode(ROOM.read_bytes()).decode())
    return doc


def build(args):
    source = args.source.resolve()
    target = args.output
    target.parent.mkdir(parents=True,exist_ok=True)
    if target.exists():
        raise FileExistsError(target)
    # Validate both input volumes before creating any deliverable.
    for _ in pages(source):
        pass
    if target.suffix == '.zip':
        with zipfile.ZipFile(target, 'x') as z:
            z.writestr('index.html',html(False),compress_type=zipfile.ZIP_DEFLATED)
            z.write(ROOM, 'room.png')
            z.write(HERE / 'readme.txt', 'readme.txt')
            z.write(HERE / 'pages.sha256', 'pages.sha256')
            for name, raw in pages(source):
                z.writestr(name, raw)
        with zipfile.ZipFile(target) as z:
            assert z.testzip() is None and z.read('index.html') == html(False).encode()
            for name, raw in pages(source):
                assert z.read(name) == raw
    elif target.suffix == '.html':
        start, end = html(True).split('<!-- PAGES -->')
        with target.open('xb') as f:
            f.write(start.encode())
            for name, raw in pages(source):
                f.write(f'<script type="application/octet-stream" id="{name}">'.encode())
                f.write(base64.b64encode(raw))
                f.write(b'</script>\n')
            f.write(end.encode())
        with target.open('rb') as f:
            assert f.read(len(start.encode())) == start.encode()
            for name, raw in pages(source):
                prefix = f'<script type="application/octet-stream" id="{name}">'.encode()
                line = f.readline()
                assert line.startswith(prefix) and line.endswith(b'</script>\n')
                assert base64.b64decode(line[len(prefix):-10], validate=True) == raw
            assert f.read() == end.encode()
    else:
        raise ValueError('Output must be .html or .zip')
    print('Built',target,target.stat().st_size,'bytes')


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='Local folders yw/ and sx/, numbered from 1.jpg')
    parser.add_argument('output', type=Path, help='New .zip or self-contained .html file')
    build(parser.parse_args())
