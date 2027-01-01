"""手动导出 Pro 背景。仅本地需要 Pillow，CI 直接使用已提交的 WebP。"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ORIGINALS = ROOT / 'developdata/resources/pictures'
DEST = ROOT / 'docs/.vuepress/public/backgrounds'
HOME = '0096e5b39207dd815a51b309268d6ee0'
NAMES = ('home', 'xinfa-begin', 'zhuxian-v2', 'luxian-v1', 'xianxian',
         'juexian', 'zhentu', 'blog', 'default', '404error')


def export(name):
    source = ORIGINALS / ((HOME if name == 'home' else name) + '.png')
    target = DEST / (name + '.webp')
    with Image.open(source) as image:
        image.save(target, quality=85, method=6, icc_profile=image.info.get('icc_profile', b''))
        with Image.open(target) as result:
            result.load()
            if result.size != image.size:
                raise ValueError(f'{name} 分辨率发生变化')
        print(name, image.size, source.stat().st_size, '->', target.stat().st_size)


if __name__ == '__main__':
    DEST.mkdir(exist_ok=True)
    for name in NAMES:
        export(name)
