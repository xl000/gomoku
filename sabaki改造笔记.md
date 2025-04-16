# Sabaki改造笔记

## 改造过程

通过修改package.json配置，改名为GomokuX和gomoku

GomokuX：用于macbook，保留棋盘上下空白，禁用“显示坐标“功能，利于摆棋美观

gomoku：用于windows，不保留棋盘上下空白，不禁用“显示坐标“功能，利于灵活讲解

### 0.环境搭建

使用yarn install相关命令，而不是直接npm install，实现多线程下载，直接使用npm往往超时。

### 1.调试步骤

#### 1)调试前的代码修改

```js
// 1.配置debug方式
// 将main.js中的如下代码
window.once('ready-to-show', () => {
    window.show()
  })
// 改成：
  window.once('ready-to-show', () => {
    window.show()
    window.webContents.openDevTools()
  })

// 2.设置source-map，方便对应源代码
// 将webpack.config.js中的mode, devtool
module.exports = (env, argv) => ({
  devtool: argv.mode === 'production' ? false : 'eval-cheap-module-source-map',
...

//改成：
 mode: "production",
 devtool: "inline-source-map",
```

#### 2)编译项目

​	npm run bundle, 从而生成bundle.js，作为运行时代码

#### 3)运行项目

​	npm start

#### 4)清理项目缓存

```Bash
# 将sabaki改成gomoku及GomokuX时，需要如下清理缓存来保证新应用的准确性

# 清理构建缓存
# rm -rf 项目路径/node_modules/.cache 似乎没有这个东西
rm -rf dist

# 清理npm/yarn全局缓存 这两句一般不用，不要轻易执行，不然容易影响改好的源代码，一不小心又得重改
# npm cache clean --force
# yarn cache clean

# 清理应用配置
rm -rf ~/Library/Application\ Support/新名称

# 查看缓存目录是否已清空
# ls -la 项目路径/node_modules/.cache 似乎没有这个东西
ls -la ~/Library/Application\ Support/新名称
```

### 2.修改源代码

#### 1)去除提子功能

 将node_modules\@sabaki\go-board\src\GoBoard.js下的makeMove函数中的Remove captured stones、Detect future ko、Detect suicide相关代码注释掉

#### 2)去除提子音效

```Js
// 将\src\modules\sabaki.js中的play sound部分，如下注释掉
// Play sounds
if (!pass) {
  sound.playPachi()
  // if (capturing || suicide) sound.playCapture()
} else {
  sound.playPass()
}
```



#### 3)去除多余星位

星位坐标体现在SabakiHQ/Shudan/blob/master/src/helper.js即项目中的node_modules\@sabaki\shudan\src\helper.js的如下函数：

```Js
// 关键词为getHoshis
export function getHoshis(width, height) {
  if (Math.min(width, height) <= 6) return [];

  let [nearX, nearY] = [width, height].map((x) => (x >= 13 ? 3 : 2));
  let [farX, farY] = [width - nearX - 1, height - nearY - 1];
  let [middleX, middleY] = [width, height].map((x) => (x - 1) / 2);

  let result = [
    [nearX, farY],
    [farX, nearY],
    [farX, farY],
    [nearX, nearY],
  ];

  if (width % 2 !== 0 && height % 2 !== 0 && width !== 7 && height !== 7)
    result.push([middleX, middleY]);
  if (width % 2 !== 0 && width !== 7)
    result.push([middleX, nearY], [middleX, farY]);
  if (height % 2 !== 0 && height !== 7)
    result.push([nearX, middleY], [farX, middleY]);

  return result;
}
```

将以上代码改为如下代码即可：

```Js
export function getHoshis(width, height) {
  if (Math.min(width, height) <= 6) return [];
  if (width == 15 || height == 15) {// 当棋盘为15乘15时，改为五子棋棋盘
      return [
      [3, 11],
      [11, 11],
      [3, 3],
      [11, 3],
      [7, 7],
    ];
  }

  let [nearX, nearY] = [width, height].map((x) => (x >= 13 ? 3 : 2));
  let [farX, farY] = [width - nearX - 1, height - nearY - 1];
  let [middleX, middleY] = [width, height].map((x) => (x - 1) / 2);

  let result = [
    [nearX, farY],
    [farX, nearY],
    [farX, farY],
    [nearX, nearY],
  ];

  if (width % 2 !== 0 && height % 2 !== 0 && width !== 7 && height !== 7)
    result.push([middleX, middleY]);
  if (width % 2 !== 0 && width !== 7)
    result.push([middleX, nearY], [middleX, farY]);
  if (height % 2 !== 0 && height !== 7)
    result.push([nearX, middleY], [farX, middleY]);

  return result;
}
```



#### 4)baduktv主题红标去除

1. **解压主题文件**  
   ```bash
   # 安装asar工具
   npm install -g asar

   # 解压.asar主题包
     asar extract baduktv.asar ./baduktv-theme
   ```

2. **修改样式文件**  
   定位解压后的 `styles.css`，找到以下代码段（约70-77行）：
   ```css
   /* 原问题代码 - 设置红色标记 */
   .shudan-vertex.shudan-marker_point.shudan-sign_-1 .shudan-marker,
   .shudan-vertex.shudan-marker_point.shudan-sign_1 .shudan-marker {
     background: #b90202;
     filter: drop-shadow(0px 0px 0.04em #b90202);
   }
   ```
   修改为：
   ```css
   /* 新代码 - 完全隐藏标记 */
   .shudan-vertex.shudan-marker_point.shudan-sign_-1 .shudan-marker,
   .shudan-vertex.shudan-marker_point.shudan-sign_1 .shudan-marker {
     background: transparent !important;
     filter: none !important;
     display: none !important;
   }
   ```

3. **重新打包主题**  
   ```bash
   asar pack ./baduktv-theme ./modified-baduktv.asar
   ```

4. **替换主题文件**  
   将新生成的 `modified-baduktv.asar` 移动到Sabaki主题目录：
   ```bash
   # Mac系统路径
   cp modified-baduktv.asar ~/Library/Application\ Support/Sabaki/themes/

   # Linux系统路径
   cp modified-baduktv.asar ~/.config/Sabaki/themes/
   ```


#### 5)修改baduktv主题

将happy主题的asar解压，将其图片复制替换baduktv的棋盘图片，asar pack 打包生成新主题即可

####  6)程序自动制作新主题

当主题使用了硬编码的 `box-shadow` 样式，而非引用全局 CSS 变量时，InfoDrawer 中的动态参数调整将失效。解决方法是将主题 CSS 中的阴影样式改用 `--shadow-x` 等变量控制，以支持主题参数双向联动。

将模版主题的style.css中的：

```css
#goban {
  box-shadow: 0 0 1em rgba(0,0,0, .8); /* ← 完全不引用任何变量 */
}
```

修改为:

```Css
#goban {
    box-shadow: var(--shadow-x, 0px) var(--shadow-y, 0px)
                var(--shadow-blur, 1em) var(--shadow-spread, 0px)
                rgba(0,0,0, .8);
 }
```

然后运行gomoku/theme_img_producer/main.py即可自定义各类新的baduktv相关主题，指定新的棋盘与背景。

```Python
import os
import shutil
import sys
import subprocess

def process_images(back_num=None, board_num=None):
    # 构造参数特征字符串作为文件夹名后缀
    param_parts = []
    if back_num is not None:
        param_parts.append(f"k{back_num}")
    if board_num is not None:
        param_parts.append(f"b{board_num}")
    param_str = "-".join(param_parts) if param_parts else "default"
    
    # 构造目标文件夹路径（无自增逻辑）
    new_folder_name = f"bdktv_{param_str}"
    new_folder_path = os.path.join('bdktv_source', new_folder_name)
    
    try:
        # 如果已存在，删除旧目录
        if os.path.exists(new_folder_path):
            shutil.rmtree(new_folder_path)
        
        # 复制模板目录
        shutil.copytree('bdktv_1', new_folder_path)
        
        # 替换背景图片
        if back_num is not None:
            back_img = f"./renju_img_sample/background/background_{back_num}.png"
            dest_back = os.path.join(new_folder_path, 'baduktvback.png')
            shutil.copy(back_img, dest_back)
        
        # 替换棋盘图片
        if board_num is not None:
            board_img = f"./renju_img_sample/board/board_{board_num}.png"
            dest_board = os.path.join(new_folder_path, 'goban_texture_smooth.png')
            shutil.copy(board_img, dest_board)
        
        # 准备 ASAR 输出
        asar_collection = "new_theme_img"
        os.makedirs(asar_collection, exist_ok=True)
        output_asar = os.path.join(asar_collection, f"{new_folder_name}.asar")
        
        # 打包
        subprocess.run(
            ["asar", "pack", new_folder_path, output_asar],
            check=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE
        )
        print(f"生成成功：{output_asar}")
    
    except Exception as e:
        print(f"操作失败：{str(e)}")
        # 出错时清理
        if os.path.exists(new_folder_path):
            shutil.rmtree(new_folder_path)
        sys.exit(1)

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("使用说明：")
        print("python3 main.py [背景编号][,棋盘编号]")
        print("示例：")
        print("python3 main.py 3,7  # 背景3 + 棋盘7")
        print("python3 main.py 5    # 仅背景5")
        print("python3 main.py ,2   # 仅棋盘2")
        sys.exit(0)

    args_input = sys.argv[1]
    parts = args_input.split(',', 1)
    
    back_num, board_num = None, None
    errors = []
    
    # 解析背景参数
    if len(parts) > 0 and parts[0]:
        if parts[0].isdigit():
            back_num = int(parts[0])
        else:
            errors.append("错误：背景编号必须为整数")
    
    # 解析棋盘参数
    if len(parts) > 1 and parts[1]:
        if parts[1].isdigit():
            board_num = int(parts[1])
        else:
            errors.append("错误：棋盘编号必须为整数")
    
    if errors:
        print("\n".join(errors))
        sys.exit(1)
    
    process_images(back_num=back_num, board_num=board_num)

```



#### 7)去除鼠标悬停手数小标记

 与tooltip有关，发现在调试模式下禁用tooltip即可去掉多余的悬停标记干扰。

结论：在/Users/xuxinliang/Desktop/about_renju/sabaki_gomoku_diy_latest/Sabaki-master/index.html中如下添加代码即可：

```Html
<!DOCTYPE html>
<html lang="en">
 ...
  <body>
    <script src="./bundle.js"></script>
    <!-- 新增：全局禁用 Tooltip 的代码 -->
    <script>
      // 第一步：立即移除所有现有 title
      document.querySelectorAll('[title]').forEach(el => {
        el.removeAttribute('title')
      })

      // 第二步：拦截后续动态生成的 title
      new MutationObserver(mutations => {
        mutations.forEach(({ target }) => {
          if (target.hasAttribute('title')) {
            target.removeAttribute('title')
          }
        })
      }).observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ['title']
      })

      // 第三步：覆盖 title 属性设置（终极拦截）
      Object.defineProperty(Element.prototype, 'title', {
        set: function(value) {
          this.dataset.title = value // 保存到 dataset 但不设置真实 title
        },
        get: function() {
          return this.dataset.title || ''
        },
        configurable: true
      })
    </script>
  </body>
</html>

```

#### 8)去除主题棋子圆圈标记

在index.html加入如下代码即可：

```js
<script>
  // 原有禁用 Tooltip 的代码...

  // 新增：动态删除特定 circle 元素的代码
  const removeCircle = () => {
    // 使用精确的 CSS 选择器定位元素
    const circle = document.querySelector(
      'circle[cx="0.5"][cy="0.5"][r="0.18"][vector-effect="non-scaling-stroke"]'
    )
    if (circle) circle.remove()
  }

  // 初始执行一次
  removeCircle()

  // 监听 DOM 变化
  new MutationObserver(() => {
    removeCircle()
  }).observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: false,
    characterData: false
  })
</script>
```

#### 9)去除死子相关渲染效果

同9)所示，在其下方加入动态代码：

```Js
// 新增：动态删除 shudan-ghost 元素的代码
       const removeShudanGhost = () => {
        const elements = document.querySelectorAll('.shudan-ghost')
        elements.forEach(element => {
          element.remove()
        })
      }

      // 初始执行一次
      removeShudanGhost()

      // 监听 DOM 变化
      new MutationObserver(() => {
        removeShudanGhost()
      }).observe(document.documentElement, {
        subtree: true,
        childList: true,
        attributes: false,
        characterData: false
      })
```

#### 10)棋盘默认尺寸19改为15

对src/components/drawers/InfoDrawer.js做修改，

在setting.js中修改设置为： 'game.default_board_size': 15,

在src/modules/enginesyncer.js中修改设置为：let boardsize = this.stateTracker.state.boardsize || [15, 15]

在src/modules/gametree.js中修改设置为：size = [15, 15]

要改的地方似乎非常多，利用全局搜索19，将可能的地方都改成15.

最后在index.css最后添加如下代码：

```css
input[name="size-width"], 
input[name="size-height"] {
  -moz-appearance: textfield;
  -webkit-appearance: none;
  appearance: none;
  pointer-events: none;
}
```

#### 11)保证棋盘上下留有空间

通过如下修改node_modules/@sabaki/shudan/src/BoundedGoban.js中的代码，发现可以直接影响棋盘留空：

```js
// 设为原来的0.9时，发现效果还可以
// let scale = Math.min(maxWidth / offsetWidth, maxHeight / offsetHeight);
let scale = Math.min(maxWidth / offsetWidth * 0.9, maxHeight / offsetHeight * 0.9);
```

分析后发现**点击显示坐标，然后关闭，这两步操作是导致棋盘上下保留空间不稳定的本质。**实际上要在BoundedGoban.js添加尺寸补偿逻辑代码，进行空间补偿从而修正到原来的棋盘大小。

```js
if (this.props.showCoordinates !== prevProps.showCoordinates) {
        console.log('[DEBUG] 坐标显示引起空间变化，现在进行空间补偿');
        const coordSpace = 20; // 坐标区域预估宽度
        
        // 修正补偿方向：显示坐标时增加可用空间
        // const adjustedMaxWidth = this.props.maxWidth + 
        //   (this.props.showCoordinates ? coordSpace : 0);
        const adjustedMaxWidth = this.props.maxWidth - 
        (this.props.showCoordinates ? coordSpace : 0);

        const adjustedMaxHeight = this.props.maxHeight +
          (this.props.showCoordinates ? coordSpace : 0);
        
        
        scale = Math.min(
          adjustedMaxWidth / offsetWidth * this.proportion,
          adjustedMaxHeight / offsetHeight * this.proportion
        );
        
        console.log('[DEBUG] 补偿后尺寸:', 
          `W:${adjustedMaxWidth} H:${adjustedMaxHeight}`);
      }
```

#### 12)前端控制棋盘缩放比例

最核心的地方在于BoundedGoban.js中的let scale = Math.min(maxWidth / offsetWidth * 0.9, maxHeight / offsetHeight * 0.9); 其中0.9即为棋盘缩放比例，可以将0.9替换为proportion参数进行前端赋值，使用“快照+全局实例法”直接打通src/components/drawers/InfoDrawer.js和node_modules/@sabaki/shudan/src/BoundedGoban.js的参数传递。

实现过程：在InfoDrawer.js信息面板中添加proportion参数声明、前端显示、初始化，在BoundedGoban.js中使用let gobanInstance = null; 与this._prevArgs实现了“快照+全局实例法”的参数传递。

代码较多，详见InfoDrawer.js与BoundedGoban.js

#### 13)棋盘阴影自定义

目标：自定义阴影位置（上、下、左、右、上左、上右、下左、下右）、阴影清晰度、阴影长度、阴影方向

经手动调试发现，棋盘阴影只与style/index.css中的#goban {
​    box-sizing: border-box;
​    box-shadow: 0 5px 20px rgba(20, 0, 15, .8);
  }的box-shadow有关系，当设置该值为none时，阴影便消失了。

最终实现：通过参数`shadowX`（X偏移）、`shadowY`（Y偏移）、`shadowBlur`（模糊度）、`shadowLen`（扩展半径）来进行棋盘阴影控制。

修改了src/components/drawers/InfoDrawer.js，在信息面板添加了阴影参数界面和声明，加入了阴影参数初始化、实时更新函数，在style/index.css中替换原有#goban相关代码为：

```Css
#goban {
    box-sizing: border-box;
    box-shadow: 
      var(--shadow-x, 0px)    /* X偏移 */
      var(--shadow-y, 0px)    /* Y偏移 */
      var(--shadow-blur, 5px) /* 模糊半径 */
      var(--shadow-spread, 10px) /* 扩展半径 */
      rgba(0, 0, 0, 0.5);
  }

/* 新增棋盘阴影参数输入框样式设置 */
.shadow-input {
  width: 30px !important;
  margin-right: 5px;
  padding: 2px 4px;
  font-size: 12px;
}
```

#### 14)任意移动棋盘位置（作废）

src/components/Goban.js的以下函数是控制棋盘位置的关键：

```js
componentDidUpdate() {
    if (!this.element || !this.element.parentElement) return

    let {maxWidth, maxHeight} = this.state

    setTimeout(() => {
      let {width, height} = this.element.getBoundingClientRect()

      let left = Math.round((maxWidth - width) / 2)
      let top = Math.round((maxHeight - height) / 2)

      if (left !== this.state.left || top !== this.state.top) {
        this.setState({left, top})
      }
    }, 0)
  }
```

通过对node_modules/@sabaki/shudan/src/BoundedGoban.js和src/components/Goban.js的改造，完成了棋盘位置的自定义。采用的是“全局变量”的方式直接打通参数传递。在这两个文件中搜索“棋盘位置”，可看到详细的代码修改。（作废，相关代码已经删除）

#### 15)主题名参数双向联动

功能：用户在 **PreferencesDrawer** 中选择某个主题后，自动将该主题名称中携带的棋盘参数（比例、阴影）**解析**并传递到 **InfoDrawer**；用户在 **InfoDrawer** 中修改这些参数时，自动 **写回主题名称**；同时立即 **应用这些参数**，更新棋盘渲染效果，无需手动点击 InfoDrawer 的 OK 按钮。

实现过程较为繁琐，涉及的文件有src/components/drawers/InfoDrawer.js、src/components/drawers/PreferencesDrawer.js、src/setting.js、style/index.css、src/modules/themeUtils.js.

详细的代码见“主题参数双向联动”相关代码。



### 3.打包

我的本地是macbook系统，故只展示在macbook的terminal下的Mac、windows的打包方法。

#### 1)mac简易目录式打包

```bash
rm -rf dist
rm -rf ~/Library/Application\ Support/gomoku
npm run bundle && electron-builder --mac --dir
```

#### 2)windows版正式打包

使用docker打包比较方便， 通过命令行启动（或双击 Docker 图标）open -a Docker，执行docker ps正常应输出空列表，而非错误提示.

##### **a.修改 ci/mv.js 脚本**

更新脚本以正确处理版本变量：

```javascript
const {renameSync} = require('fs')
const {name, version} = require('../package.json')

let [from, to] = [2, 3]
  .map(i => process.argv[i])
  .map(x => x
    .replace(/x\.x\.x/g, version)
    .replace(/\${version}/g, version)  // [!code ++]
    .replace(/sabaki/g, name)
  )

console.log(`Renaming: ${from} -> ${to}`)
renameSync(from, to)
```

##### **b.调整打包脚本参数**

在 `package.json` 中添加修改脚本参数格式：

```json
{
  "scripts": {
    ... 其他不变
    
    "dist:win32": "npm run bundle && electron-builder -w --ia32 && node ./ci/mv.js ./dist/gomoku-vx.x.x-win.exe ./dist/gomoku-v${version}-win-ia32-setup.exe",
    "dist:win64": "npm run bundle && electron-builder -w --x64 && node ./ci/mv.js './dist/gomoku-vx.x.x-win.exe' './dist/gomoku-v${version}-win-x64-setup.exe'",
    "dist:win32-portable": "npm run bundle && electron-builder -w portable --ia32 && node ./ci/mv.js ./dist/gomoku-vx.x.x-win.exe ./dist/gomoku-v${version}-win-ia32-portable.exe",
    "dist:win64-portable": "npm run bundle && electron-builder -w portable --x64 && node ./ci/mv.js ./dist/gomoku-vx.x.x-win.exe ./dist/gomoku-v${version}-win-x64-portable.exe",
    "dist:win": "npm run dist:win32 && npm run dist:win64 && npm run dist:win32-portable && npm run dist:win64-portable",

  	... 其他不变
  }
}
```

##### **c.执行修正后的打包命令**

```bash
# 清理并重新打包
rm -rf dist/
rm -rf ~/Library/Application\ Support/gomoku

docker run -v "$PWD":/app -w /app electronuserland/builder:wine \
  /bin/bash -c "npm install && npm run dist:win64"

# 验证输出文件名
ls -lh dist/gomoku-v0.52.2-win-x64-setup.exe
```

#### 3)mac版正式打包

在package.json中对mac项如下设置：

```Json
"mac": {
      "target": ["dmg", "zip"],
      "category": "public.app-category.board-games",
      "artifactName": "gomoku-v${version}-mac-${arch}.${ext}"
    },
```

原本已经包含mac下打包的脚本：

```shell
"dist:macos": "npm run bundle && electron-builder -m --x64 --arm64"
```

如果只想打包当前 CPU 架构（比如是 M1/M2/M3 芯片的 Mac），可以简化为只打 arm64：

```Shell
rm -rf dist
rm -rf ~/Library/Application\ Support/gomoku
npm run bundle && electron-builder -m --arm64
```

或者直接跑已有的(我目前使用的打包方式)：

```Shell
rm -rf dist
rm -rf ~/Library/Application\ Support/gomoku
npm run dist:macos
```













## Todolist

#### 1.双击出现神之一手的效果

#### 2.学习ps处理图片，进行背景图片智能填充和拉伸

#### 3.添加“调整棋盘中心坐标“功能，使得棋盘能在背景图中上下左右移动（作废）

#### 6.分享到GitHub并附上本笔记

#### 7.引入动态背景（视频）

#### 8.2D画面变为3D全景





## 相关知识

### 1.在控制台实时查看棋盘渲染前的所有参数

```
window.__gobanInstance.componentDidUpdate = function(prevProps) {
    console.log('Props变化:', {
      old: prevProps,
      new: this.props
    });
    // 调用原始方法
    return this.__proto__.componentDidUpdate.apply(this, arguments);
  }
```



### 2.背景图片加载方式及预览代码

```Python
'''
此代码用于显示经过 Sabaki 处理后的最终效果
蓝色虚线框表示原始图片的完整宽高比在最终渲染中的参考位置
标题显示目标分辨率（2560×1440）
关键逻辑验证：

当原始图片宽高比大于 16:9 时，左右各裁去25%
当原始图片宽高比小于 16:9 时，上下各裁去12.5%
最终始终强制转换为 16:9 比例
建议使用不同比例的测试图片（如 4:3、3:2、21:9）运行此代码，观察虚线框的变化即可直观理解 Sabaki 的背景处理机制。'''


import matplotlib.pyplot as plt
import matplotlib.patches as patches
from PIL import Image
import numpy as np

# Sabaki 背景处理参数
TARGET_RATIO = 16/9    # 目标宽高比
TARGET_SIZE = (2560, 1440)  # 最终渲染尺寸

def visualize_sabaki_background(image_path):
    # 加载原始图片
    orig_img = Image.open(image_path)
    orig_w, orig_h = orig_img.size

    # 计算裁剪区域
    if orig_w / orig_h > TARGET_RATIO:
        # 横向裁剪
        crop_w = int(orig_h * TARGET_RATIO)
        crop_h = orig_h
        x = (orig_w - crop_w) * 0.75
        y = 0
        crop_type = "horizontal"
    else:
        # 纵向裁剪
        crop_w = orig_w
        crop_h = int(orig_w / TARGET_RATIO)
        x = 0
        y = (orig_h - crop_h) * 0.5
        crop_type = "vertical"

    # 创建可视化布局
    fig, axs = plt.subplots(1, 2, figsize=(18, 8))

    # ========== 左侧：原始图片 ==========
    axs[0].imshow(orig_img)
    # 绘制实际裁剪框
    rect_crop = patches.Rectangle(
        (x, y), crop_w, crop_h,
        linewidth=3, edgecolor='r', linestyle='--', facecolor='none'
    )
    axs[0].add_patch(rect_crop)
    # 绘制理论最大保留框
    if crop_type == "horizontal":
        max_retain_w = orig_h * TARGET_RATIO
        rect_max = patches.Rectangle(
            ((orig_w - max_retain_w)/2, 0), max_retain_w, orig_h,
            linewidth=2, edgecolor='lime', facecolor='none'
        )
    else:
        max_retain_h = orig_w / TARGET_RATIO
        rect_max = patches.Rectangle(
            (0, (orig_h - max_retain_h)/2), orig_w, max_retain_h,
            linewidth=2, edgecolor='lime', facecolor='none'
        )
    axs[0].add_patch(rect_max)
    axs[0].set_title(f"Original Image ({orig_w}x{orig_h})\n"
                    f"Red Dashed: Actual Crop Area\n"
                    f"Green Solid: Max Safe Area")

    # ========== 右侧：最终显示效果 ==========
    # 生成最终显示图像
    cropped = orig_img.crop((x, y, x + crop_w, y + crop_h))
    resized = cropped.resize(TARGET_SIZE, Image.LANCZOS)
    axs[1].imshow(resized)

    # 计算原图完整轮廓在最终图像中的位置
    scale_factor = TARGET_SIZE[0] / crop_w if crop_type == "horizontal" else TARGET_SIZE[1] / crop_h
    orig_in_final_w = orig_w * scale_factor
    orig_in_final_h = orig_h * scale_factor
    x_offset = (TARGET_SIZE[0] - orig_in_final_w) / 2
    y_offset = (TARGET_SIZE[1] - orig_in_final_h) / 2

    # 绘制原图完整轮廓
    rect_orig = patches.Rectangle(
        (x_offset, y_offset), orig_in_final_w, orig_in_final_h,
        linewidth=3, edgecolor='b', linestyle=':', facecolor='none',
        label='Original Image Boundary'
    )
    axs[1].add_patch(rect_orig)

    # 绘制实际显示区域
    rect_display = patches.Rectangle(
        (0, 0), TARGET_SIZE[0], TARGET_SIZE[1],
        linewidth=2, edgecolor='r', facecolor='none',
        label='Sabaki Display Area'
    )
    axs[1].add_patch(rect_display)

    axs[1].set_title(f"Final Display ({TARGET_SIZE[0]}x{TARGET_SIZE[1]})\n"
                    f"Blue Dashed: Original Image Projection\n"
                    f"Red Solid: Actual Display Area")

    plt.tight_layout()
    plt.show()

# 使用示例
visualize_sabaki_background("background_22.png")
```

