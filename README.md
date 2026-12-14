# 科学探险家 · 微观世界

翻开课本，点一下插图，让器材和观察对象从书页上升起。V2.7 收录六课，可用鼠标或触屏操作。观察记录保存在当前浏览器。

**[在线翻书](https://lindanda-1.github.io/NightGiant-play/science-explorer/)**　·　[完整课本离线包](downloads/ScienceExplorer.zip)　·　[操作指南](guide/README.txt)　·　[素材来源](assets/README.md)　·　[历史版本](archive/README.md)

## 课程与源文件

| 课时 | 学生可以做什么 | 主要代码 |
| --- | --- | --- |
| 01　研究放大镜 | 移动放大镜，调整物距，看清叶脉 | [光学实验](src/optics.js) |
| 02　怎样放得更大 | 组合两片透镜，改变镜距 | [器材模型](src/models.js) |
| [03　用简易显微镜观察](https://lindanda-1.github.io/NightGiant-play/science-explorer/#lesson3) | 旋转镜身、选择样本，靠近目镜调焦 | [显微镜](src/microscope.js) |
| [04　观察洋葱表皮细胞](https://lindanda-1.github.io/NightGiant-play/science-explorer/#lesson4) | 找细胞边界，把模型逐层展开 | [洋葱](src/onion.js) |
| [05　观察更多的生物细胞](https://lindanda-1.github.io/NightGiant-play/science-explorer/#lesson5) | 调节气孔，模拟红细胞载氧和送氧 | [细胞模型](src/atlas.js) |
| [06　观察水中微小的生物](https://lindanda-1.github.io/NightGiant-play/science-explorer/#lesson6) | 引导绿草履虫和眼虫游动，对照实拍慢放 | [水中生物](src/atlas.js) |

## 管理项目

- [src](src/) 保存可编辑的程序。翻页和镜头在 [book.js](src/book.js)，界面与样式在 [ui](src/ui/)。[index.html](src/index.html) 决定各段代码的组合顺序。
- [assets](assets/) 保存原始素材、插图、视频预览图与署名。[vendor](vendor/) 保存 Three.js 和 MIT 许可。
- [docs](docs/) 是可以单独发布的网站，含入口、四段 MP4 和 [V1 预览](docs/v1/)。构建时也从这里读取 MP4。
- [guide](guide/) 是学生用的说明。[downloads](downloads/) 提供带录像的完整课本。下载 ZIP 并解压，使用支持 WebGL 和 H.264 的浏览器打开其中的 index.html。
- [archive](archive/) 保存过往课本的独立快照，更新当前课程时无需修改。

## 本地预览与更新

使用 Python 3.9 或更新版本，在项目根目录运行下列命令。构建工具仅用 Python 标准库。

```sh
python3 tools/build.py --check
python3 -m http.server 8080 --bind 127.0.0.1 --directory docs
```

打开 <http://127.0.0.1:8080/>。网页版本按需加载 MP4，离线版把影片嵌入 HTML。修改源文件后运行以下两条命令，再检查变更。

```sh
python3 tools/build.py
python3 tools/build.py --check
```

确认网页、录像与离线课本都能打开后，将源码、生成的网页和 ZIP 一起提交。当前专用分支独立保存整套项目。原分享站由 NightGiant-play 的 main 分支提供服务，更新线上版本时仅同步 docs 里的文件到 main 的 science-explorer 目录。不要把整条分支合入 main。
