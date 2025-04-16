import * as remote from '@electron/remote'
import classNames from 'classnames'
import {h, Component, toChildArray} from 'preact'
import Pikaday from 'pikaday'
import {parseDates, stringifyDates} from '@sabaki/sgf'

import sabaki from '../../modules/sabaki.js'
import {
  popupMenu,
  shallowEquals,
  lexicalCompare,
  noop
} from '../../modules/helper.js'
import i18n from '../../i18n.js'

import Drawer from './Drawer.js'

const t = i18n.context('InfoDrawer')
const setting = remote.require('./setting')

// 新增代码：用于与 主题参数 联动
import fs from 'fs'
import path from 'path'
import debounce from 'lodash.debounce'  // 引入防抖函数
// ---------------------------

class InfoDrawerItem extends Component {
  render({title, children}) {
    children = toChildArray(children)

    return h(
      'li',
      {},
      h('label', {}, h('span', {}, title + ':'), children[0]),
      children.slice(1)
    )
  }
}

export default class InfoDrawer extends Component {
  constructor(props) {
    super(props)

    // 主题名参数双向联动：添加默认参数获取方法
    this.getDefaultThemeParams = () => ({
      proportion: 0.9,
      shadowX: 0,
      shadowY: 0,
      shadowBlur: 0,
      shadowLen: 0
    })

    // 主题名参数双向联动：添加参数解析方法
    this.parseThemeName = (themeName) => {
      const parts = themeName.split('@')
      if (parts.length < 2) return this.getDefaultThemeParams()
      
      const params = parts[1].split(',').map(Number)
      return {
        proportion: params[0] || 0.9,
        shadowX: params[1] || 0,
        shadowY: params[2] || 0,
        shadowBlur: params[3] || 0,
        shadowLen: params[4] || 0
      }
    }

    // 新增主题变化监听器
    this.handleThemeChange = ({key, value}) => {
      if (key === 'theme.current') {
        const themes = setting.getThemes()
        const currentTheme = themes[value]
        if (currentTheme) {
          const params = this.parseThemeName(currentTheme.name)
          this.setState({
            proportion: params.proportion,
            shadowX: params.shadowX,
            shadowY: params.shadowY,
            shadowBlur: params.shadowBlur,
            shadowLen: params.shadowLen,
            isEditing: false // 重置编辑状态
          }, 
          // this.updateShadowStyles)
          () => {
            this.updateShadowStyles();
            this.applyGameInfo(); // 自动提交，使效果立即生效
          });
        }
      }
    }

    // 订阅设置变更事件
    setting.events.on(sabaki.window.id, 'change', this.handleThemeChange)

    this.state = {
      currentTheme: setting.get('theme.current')
    }

    this.state = {
      showResult: false,
      blackName: null,
      blackRank: null,
      whiteName: null,
      whiteRank: null,
      syncerEngines: [null, null],
      gameName: null,
      eventName: null,
      gameComment: null,
      date: null,
      result: null,
      komi: null,
      // 新增棋盘阴影相关参数
      shadowX: 0,
      shadowY: 0,
      shadowBlur: 0,
      shadowLen: 0,
      // -----------------
      handicap: 0,
      size: [null, null],
      proportion: 0.9, // 新增“棋盘比例”字段
      // 标记是否正在编辑中，避免 componentWillReceiveProps 中覆盖
      isEditing: false
    }


    // 输入框的onInput事件会频繁触发文件写入操作，增加此防抖机制
    // 定义防抖更新主题名（500ms 防抖）
    this.debouncedUpdateThemeName = debounce(() => {
      const currentThemeId = setting.get('theme.current');
      const themes = setting.getThemes();
      const currentTheme = themes[currentThemeId];
      if (currentTheme) {
        const themePath = currentTheme.path;
        const themeNameFile = path.join(themePath, '.theme_name');
        console.log('currentTheme.name:' + currentTheme.name)

        let [baseName] = currentTheme.name.split('@');
        const { proportion, shadowX, shadowY, shadowBlur, shadowLen } = this.state;
        const newName = `${baseName}@${proportion},${shadowX},${shadowY},${shadowBlur},${shadowLen}`;
        try {
          fs.writeFileSync(themeNameFile, newName);
          // 仅在防抖函数中调用 loadThemes 以更新主题列表
          setting.loadThemes();
        } catch (err) {
          console.error('更新主题名失败:', err);
        }
      }
    }, 500);
    // ------------------------------------------------------------------


    // this.handleSubmitButtonClick = async evt => {
    //   evt.preventDefault()

    //   // 为了直接设置棋盘比例，通过window对象访问实例
    //   if (window.__gobanInstance) {
    //     window.__gobanInstance.setProportion(this.state.proportion);
    //   }

    //   let emptyTree = this.props.gameTree.root.children.length === 0
    //   let keys = [
    //     'blackName',
    //     'blackRank',
    //     'whiteName',
    //     'whiteRank',
    //     'gameName',
    //     'eventName',
    //     'gameComment',
    //     'date',
    //     'result',
    //     'komi',
    //     // 新增棋盘阴影相关
    //     'shadowX',
    //     'shadowY',
    //     'shadowBlur',
    //     'shadowLen',
    //     'proportion' // 新增棋盘比例
    //   ]

    //   let data = keys.reduce((acc, key) => {
    //     acc[key] =
    //       Array.isArray(this.state[key]) &&
    //       this.state[key].every(x => x == null)
    //         ? null
    //         : this.state[key]
    //     return acc
    //   }, {})

    //   if (emptyTree) {
    //     data.handicap = this.state.handicap
    //     data.size = this.state.size
    //   }

    //   sabaki.setGameInfo(data)
    //   sabaki.closeDrawer()

    //   this.state.syncerEngines.forEach((syncerEngine, i) => {
    //     let playerSyncerId = null

    //     if (syncerEngine != null) {
    //       let {syncer, engine} = syncerEngine

    //       if (syncer == null) {
    //         syncer = sabaki.attachEngines([engine])[0]
    //       }

    //       playerSyncerId = syncer.id
    //     }

    //     sabaki.setState({
    //       [i === 0
    //         ? 'blackEngineSyncerId'
    //         : 'whiteEngineSyncerId']: playerSyncerId
    //     })
    //   })
    // }

    // this.handleCancelButtonClick = evt => {
    //   evt.preventDefault()
    //   this.setState({ isEditing: false }); // 重置编辑状态
    //   sabaki.closeDrawer()
    // }

    /**为实现：当用户在 PreferencesDrawer 中切换主题时，
     * 自动触发 InfoDrawer 的 OK 提交逻辑（即 handleSubmitButtonClick），
     * 使得棋盘样式即时刷新，无需用户手动点 InfoDrawer 的 OK 按钮。
     * 将以上代码进行如下替换--------------------------------------------- */
    this.handleSubmitButtonClick = evt => {
      evt.preventDefault();
      this.applyGameInfo();
    };
    // -----------------------------------------------------------------

    this.handleBoardWidthFocus = () => {
      this.combinedSizeFields = this.state.size[0] === this.state.size[1]
    }

    this.handleBoardWidthChange = evt => {
      let {value} = evt.currentTarget
      if (value === '' || isNaN(value)) value = null
      else value = +value

      this.setState(({size: [, height]}) => ({
        size: [value, this.combinedSizeFields ? value : height]
      }))
    }

    this.handleBoardHeightChange = evt => {
      let {value} = evt.currentTarget
      if (value === '' || isNaN(value)) value = null
      else value = +value

      this.setState(({size: [width]}) => ({size: [width, value]}))
    }

    this.handleSizeSwapButtonClick = () => {
      this.setState(({size}) => ({size: size.reverse()}))
    }

    this.handleSwapPlayers = () => {
      this.setState(({blackName, blackRank, whiteName, whiteRank}) => ({
        blackName: whiteName,
        whiteName: blackName,
        blackRank: whiteRank,
        whiteRank: blackRank
      }))
    }

    this.handleDateInputChange = evt => {
      this.setState({date: evt.currentTarget.value})
      this.markDates()
    }

    this.handleDateInputFocus = () => {
      this.pikaday.show()
    }

    this.handleDateInputBlur = () => {
      setTimeout(() => {
        if (!this.elementInPikaday(document.activeElement)) this.pikaday.hide()
      }, 50)
    }

    this.handleShowResultClick = () => {
      this.setState({showResult: true})
    }

    this.handleInputChange = [
      'blackRank',
      'blackName',
      'whiteRank',
      'whiteName',
      'gameName',
      'eventName',
      'gameComment',
      'komi',
      // 新增棋盘阴影相关参数
      'shadowX',
      'shadowY',
      'shadowBlur',
      'shadowLen',
      // -----------------
      'result',
      'handicap',
      'proportion'// 新增棋盘缩放比例
    ].reduce((acc, key) => {
      acc[key] = ({currentTarget}) => {
        // this.setState({
        //   [key]: currentTarget.value === '' ? null : currentTarget.value
        // })
        // 标记为正在编辑
        this.setState({ isEditing: true })
        this.setState({
          [key]: currentTarget.value === '' ? null : currentTarget.value
        }, () => {
          // 阴影状态更新后触发样式更新
          // if (key.startsWith('shadow')) this.updateShadowStyles()

          if (key.startsWith('shadow') || key === 'proportion') {
            this.updateShadowStyles();
            // 不在这里写入主题文件，而是进行防抖
            this.debouncedUpdateThemeName();
          }
        })

        // 新增主题名参数双向联动相关代码-----------------------------
        // 更新样式
        if (key.startsWith('shadow')) this.updateShadowStyles()
        
          // 更新主题名称
          const currentThemeId = setting.get('theme.current')
          const themes = setting.getThemes()
          const currentTheme = themes[currentThemeId]
          if (currentTheme) {
            const themePath = currentTheme.path
            const themeNameFile = path.join(themePath, '.theme_name')
            
            // 解析原名称并生成新名称
            let [baseName] = currentTheme.name.split('@')
            console.log('currentTheme.name:' + currentTheme.name)

            console.log('baseName:' + baseName)
            const {proportion, shadowX, shadowY, shadowBlur, shadowLen} = this.state
            const newName = `${baseName}@${proportion},${shadowX},${shadowY},${shadowBlur},${shadowLen}`
            console.log('newName:' + newName)

            // 写入文件并重新加载主题
            try {
              fs.writeFileSync(themeNameFile, newName)
              setting.loadThemes()
            } catch (err) {
              console.error('更新主题名失败:', err)
            }
          }
          // -------------------------------------------------------
      }

      return acc
    }, {})

    this.handleEngineMenuClick = [0, 1].map(index => evt => {
      let engines = setting.get('engines.list')
      let {attachedEngineSyncers} = this.props
      let nameKey = ['blackName', 'whiteName'][index]
      let autoName =
        this.state.syncerEngines[index] == null
          ? this.state[nameKey] == null
          : this.state[nameKey] === this.state.syncerEngines[index].engine.name

      let template = [
        {
          label: t('Manual'),
          type: 'checkbox',
          checked: this.state.syncerEngines[index] == null,
          click: () => {
            this.setState(state => ({
              syncerEngines: Object.assign(state.syncerEngines, {
                [index]: null
              }),
              [nameKey]: autoName ? null : state[nameKey]
            }))
          }
        },
        {type: 'separator'},
        ...attachedEngineSyncers.map(syncer => ({
          label: syncer.engine.name || t('(Unnamed Engine)'),
          type: 'checkbox',
          checked:
            this.state.syncerEngines[index] != null &&
            this.state.syncerEngines[index].syncer === syncer,
          click: () => {
            this.setState(state => ({
              syncerEngines: Object.assign(state.syncerEngines, {
                [index]: {syncer, engine: syncer.engine}
              }),
              [nameKey]: autoName ? syncer.engine.name : state[nameKey]
            }))
          }
        })),
        attachedEngineSyncers.length > 0 && {type: 'separator'},
        {
          label: t('Attach Engine'),
          submenu: engines.map(engine => ({
            label: engine.name || t('(Unnamed Engine)'),
            type: 'checkbox',
            checked:
              this.state.syncerEngines[index] != null &&
              this.state.syncerEngines[index].syncer == null &&
              this.state.syncerEngines[index].engine === engine,
            click: () => {
              this.setState(state => ({
                syncerEngines: Object.assign(state.syncerEngines, {
                  [index]: {engine}
                }),
                [nameKey]: autoName ? engine.name : state[nameKey]
              }))
            }
          }))
        },
        {
          label: t('Manage Engines…'),
          click: () => {
            sabaki.setState({preferencesTab: 'engines'})
            sabaki.openDrawer('preferences')
          }
        }
      ].filter(x => !!x)

      let {left, bottom} = evt.currentTarget.getBoundingClientRect()
      popupMenu(template, left, bottom)
    })
  }

  // componentWillReceiveProps({
  //   gameInfo,
  //   show,
  //   attachedEngineSyncers,
  //   blackEngineSyncerId,
  //   whiteEngineSyncerId
  // }) {
  //   if (!this.props.show && show) {
  //     this.setState({
  //       ...gameInfo,
  //       syncerEngines: [blackEngineSyncerId, whiteEngineSyncerId].map(id => {
  //         let syncer = attachedEngineSyncers.find(syncer => syncer.id === id)
  //         return syncer == null ? null : {syncer, engine: syncer.engine}
  //       }),
  //       showResult:
  //         !gameInfo.result ||
  //         gameInfo.result.trim() === '' ||
  //         setting.get('app.always_show_result') === true
  //     })

  //     // 新增主题参数双向联动解析逻辑
  //     // 如果用户还没有修改过阴影参数，再从主题解析
  //     if (!this.state.isEditing) {
  //       const currentThemeId = setting.get('theme.current');
  //       const themes = setting.getThemes();
  //       const currentTheme = themes[currentThemeId];
  //       if (currentTheme) {
  //         const params = this.parseThemeName(currentTheme.name);
  //         this.setState({
  //           proportion: params.proportion,
  //           shadowX: params.shadowX,
  //           shadowY: params.shadowY,
  //           shadowBlur: params.shadowBlur,
  //           shadowLen: params.shadowLen
  //         }, this.updateShadowStyles);
  //       }
  //     }
  //   }

    
  // }
  // ----改造以上方法如下，两种都实现了主题参数双向联动功能：-------------------------
  componentWillReceiveProps(nextProps) {
    const {gameInfo, show, attachedEngineSyncers, blackEngineSyncerId, whiteEngineSyncerId} = nextProps;
  
    // 不管是否 show，只要 gameInfo 有变化且用户没有在编辑，就更新
    if (!this.state.isEditing && gameInfo !== this.props.gameInfo) {
      const { proportion, shadowX, shadowY, shadowBlur, shadowLen } = gameInfo;
  
      if ([proportion, shadowX, shadowY, shadowBlur, shadowLen].every(x => x != null)) {
        this.setState({
          proportion,
          shadowX,
          shadowY,
          shadowBlur,
          shadowLen
        }, this.updateShadowStyles);
      }
    }
  
    // InfoDrawer 被打开时的逻辑仍保留
    if (!this.props.show && show) {
      this.setState({
        ...gameInfo,
        syncerEngines: [blackEngineSyncerId, whiteEngineSyncerId].map(id => {
          let syncer = attachedEngineSyncers.find(syncer => syncer.id === id)
          return syncer == null ? null : {syncer, engine: syncer.engine}
        }),
        showResult:
          !gameInfo.result ||
          gameInfo.result.trim() === '' ||
          setting.get('app.always_show_result') === true
      })
    }
  }
  

  componentDidMount() {
    this.updateShadowStyles() // 初始化阴影样式
    this.preparePikaday()
  }

  componentDidUpdate(prevProps) {
    // 为实现主题名参数双向联动，添加以下代码：-------------------------------------
    // 当全局 gameInfo 发生变化（例如通过 PreferencesDrawer 切换主题后调用 sabaki.setGameInfo），更新本地阴影参数
    if (this.props.gameInfo !== prevProps.gameInfo && !this.state.isEditing) {
      const { proportion, shadowX, shadowY, shadowBlur, shadowLen } = this.props.gameInfo;
      // 如果传入的参数有效，则更新本地 state
      if (
        proportion != null &&
        shadowX != null &&
        shadowY != null &&
        shadowBlur != null &&
        shadowLen != null
      ) {
        this.setState({
          proportion,
          shadowX,
          shadowY,
          shadowBlur,
          shadowLen
        }, this.updateShadowStyles);
      }
    }
    // -----------------------------------------

    if (!prevProps.show && this.props.show) {
      this.firstFocusElement.focus()
    }
  }

  shouldComponentUpdate({show}) {
    return show !== this.props.show || show
  }

  markDates() {
    let dates = (parseDates(this.state.date || '') || []).filter(
      x => x.length === 3
    )

    for (let el of this.pikaday.el.querySelectorAll('.pika-button')) {
      let year = +el.dataset.pikaYear
      let month = +el.dataset.pikaMonth
      let day = +el.dataset.pikaDay

      el.parentElement.classList.toggle(
        'is-multi-selected',
        dates.some(d => {
          return shallowEquals(d, [year, month + 1, day])
        })
      )
    }
  }

  adjustPikadayPosition() {
    let {left, top} = this.dateInputElement.getBoundingClientRect()
    let {el} = this.pikaday
    let {height} = el.getBoundingClientRect()

    el.style.position = 'absolute'
    el.style.left = Math.round(left) + 'px'
    el.style.top = Math.round(top - height) + 'px'
  }

  elementInPikaday(element) {
    while (element.parentElement) {
      if (element === this.pikaday.el) return true
      element = element.parentElement
    }

    return false
  }

  preparePikaday() {
    this.pikaday = new Pikaday({
      position: 'top left',
      firstDay: 1,
      yearRange: 6,
      keyboardInput: false,
      i18n: {
        previousMonth: t('Previous Month'),
        nextMonth: t('Next Month'),
        months: [...Array(12)].map((_, i) => i18n.formatMonth(i)),
        weekdays: [...Array(7)].map((_, i) => i18n.formatWeekday(i)),
        weekdaysShort: [...Array(7)].map((_, i) => i18n.formatWeekdayShort(i))
      },

      onOpen: () => {
        if (!this.pikaday) return

        let dates = (parseDates(this.state.date || '') || []).filter(
          x => x.length === 3
        )

        if (dates.length > 0) {
          this.pikaday.setDate(dates[0].join('-'), true)
        } else {
          this.pikaday.gotoToday()
        }

        this.adjustPikadayPosition()
      },
      onDraw: () => {
        if (!this.pikaday || !this.pikaday.isVisible()) return

        this.adjustPikadayPosition()
        this.markDates()

        this.dateInputElement.focus()
      },
      onSelect: date => {
        if (!this.pikaday) return

        let dates = parseDates(this.state.date || '') || []
        date = [date.getFullYear(), date.getMonth() + 1, date.getDate()]

        if (!dates.some(x => shallowEquals(x, date))) {
          dates.push(date)
        } else {
          dates = dates.filter(x => !shallowEquals(x, date))
        }

        this.setState({
          date: stringifyDates(dates.sort(lexicalCompare))
        })
        this.markDates()
      }
    })

    // Hack for removing keyboard input support of Pikaday
    document.removeEventListener('keydown', this.pikaday._onKeyChange)

    this.pikaday.hide()

    document.body.appendChild(this.pikaday.el)
    document.body.addEventListener('click', evt => {
      if (
        this.pikaday.isVisible() &&
        document.activeElement !== this.dateInputElement &&
        evt.target !== this.dateInputElement &&
        !this.elementInPikaday(evt.target)
      )
        this.pikaday.hide()
    })

    window.addEventListener('resize', () => this.adjustPikadayPosition())
  }

  render(
    {gameTree, currentPlayer, show},
    {
      showResult,
      blackName,
      blackRank,
      whiteName,
      whiteRank,
      syncerEngines,
      gameName,
      eventName,
      gameComment,
      date,
      result,
      komi,
      // 新增阴影参数解构
      shadowX,
      shadowY,
      shadowBlur,
      shadowLen,
      // ----------------
      handicap,
      size,
      proportion // 新增的棋盘比例字段
    }
  ) {
    let emptyTree = gameTree.root.children.length === 0

    return h(
      Drawer,
      {
        type: 'info',
        show
      },

      h(
        'form',
        {},
        h(
          'section',
          {},
          h(
            'span',
            {},

            h('img', {
              tabIndex: 0,
              src: './node_modules/@primer/octicons/build/svg/chevron-down.svg',
              width: 16,
              height: 16,
              class: classNames({menu: true, active: syncerEngines[0] != null}),
              onClick: this.handleEngineMenuClick[0]
            }),
            ' ',

            h('input', {
              type: 'text',
              name: 'rank_1',
              placeholder: t('Rank'),
              value: blackRank,
              onInput: this.handleInputChange.blackRank
            }),

            h('input', {
              ref: el => (this.firstFocusElement = el),
              type: 'text',
              name: 'name_1',
              placeholder: t('Black'),
              value: blackName,
              onInput: this.handleInputChange.blackName
            })
          ),

          h('img', {
            class: 'current-player',
            src: `./img/ui/player_${currentPlayer}.svg`,
            height: 31,
            title: t('Swap'),
            onClick: this.handleSwapPlayers
          }),

          h(
            'span',
            {},
            h('input', {
              type: 'text',
              name: 'name_-1',
              placeholder: t('White'),
              value: whiteName,
              onInput: this.handleInputChange.whiteName
            }),

            h('input', {
              type: 'text',
              name: 'rank_-1',
              placeholder: t('Rank'),
              value: whiteRank,
              onInput: this.handleInputChange.whiteRank
            })
          ),
          ' ',

          h('img', {
            tabIndex: 0,
            src: './node_modules/@primer/octicons/build/svg/chevron-down.svg',
            width: 16,
            height: 16,
            class: classNames({menu: true, active: syncerEngines[1] != null}),
            onClick: this.handleEngineMenuClick[1]
          })
        ),

        h(
          'ul',
          {},
          h(
            InfoDrawerItem,
            {title: t('Name')},
            h('input', {
              type: 'text',
              placeholder: t('(Unnamed)'),
              value: gameName,
              onInput: this.handleInputChange.gameName
            })
          ),
          h(
            InfoDrawerItem,
            {title: t('Event')},
            h('input', {
              type: 'text',
              placeholder: t('None'),
              value: eventName,
              onInput: this.handleInputChange.eventName
            })
          ),
          h(
            InfoDrawerItem,
            {title: t('Date')},
            h('input', {
              ref: el => (this.dateInputElement = el),
              type: 'text',
              placeholder: t('None'),
              value: date,

              onFocus: this.handleDateInputFocus,
              onBlur: this.handleDateInputBlur,
              onInput: this.handleDateInputChange
            })
          ),
          h(
            InfoDrawerItem,
            {title: t('Comment')},
            h('input', {
              type: 'text',
              placeholder: t('None'),
              value: gameComment,
              onInput: this.handleInputChange.gameComment
            })
          ),
          h(
            InfoDrawerItem,
            {title: t('Result')},
            showResult
              ? h('input', {
                  type: 'text',
                  placeholder: t('None'),
                  value: result,
                  onInput: this.handleInputChange.result
                })
              : h(
                  'button',
                  {
                    type: 'button',
                    onClick: this.handleShowResultClick
                  },
                  t('Show')
                )
          ),
          h(
            InfoDrawerItem,
            {title: t('Komi')},
            h('input', {
              type: 'number',
              name: 'komi',
              step: 0.5,
              placeholder: 0,
              value: komi == null ? '' : komi,
              onInput: this.handleInputChange.komi
            }),
            // ---------新增棋盘阴影相关参数-------------
            h('span', {}, '  Shadow: '),
            h('input', {
              type: 'number',
              name: 'shadowX',
              className: 'shadow-input', // 添加类名
              placeholder: '0',
              step: 1,
              value: shadowX == null ? '' : shadowX,
              onInput: this.handleInputChange.shadowX
            }),
            h('input', {
              type: 'number',
              name: 'shadowY',
              className: 'shadow-input', // 添加类名
              placeholder: '0',
              step: 1,
              value: shadowY == null ? '' : shadowY,
              onInput: this.handleInputChange.shadowY
            }),
            h('input', {
              type: 'number',
              name: 'shadowBlur',
              className: 'shadow-input', // 添加类名
              placeholder: '0',
              step: 1,
              value: shadowBlur == null ? '' : shadowBlur,
              onInput: this.handleInputChange.shadowBlur
            }),
            h('input', {
              type: 'number',
              name: 'shadowLen',
              className: 'shadow-input', // 添加类名
              placeholder: '0',
              step: 1,
              value: shadowLen == null ? '' : shadowLen,
              onInput: this.handleInputChange.shadowLen
            })
            // --------------------------------------------

          ),
          
          h(
            InfoDrawerItem,
            {title: t('Handicap')},
            h(
              'select',
              {
                selectedIndex: Math.max(0, handicap - 1),
                disabled: !emptyTree,
                onChange: this.handleInputChange.handicap
              },

              h('option', {value: 0}, t('No stones')),
              [...Array(8)].map((_, i) =>
                h(
                  'option',
                  {value: i + 2},
                  t(p => `${p.stones} stones`, {
                    stones: i + 2
                  })
                )
              )
            ),
          ),
          h(
            InfoDrawerItem,
            {title: t('Board Size')},
            h('input', {
              type: 'number',
              name: 'size-width',
              placeholder: 15,
              max: 25,
              min: 2,
              value: size[0],
              // disabled: !emptyTree,
              onFocus: this.handleBoardWidthFocus,
              onInput: this.handleBoardWidthChange
            }),
            ' ',

            h(
              'span',
              {
                title: t('Swap'),
                style: {cursor: emptyTree ? 'pointer' : 'default'},
                onClick: !emptyTree ? noop : this.handleSizeSwapButtonClick
              },
              '×'
            ),
            ' ',

            h('input', {
              type: 'number',
              name: 'size-height',
              placeholder: 15,
              max: 25,
              min: 3,
              value: size[1],
              // disabled: !emptyTree,
              onInput: this.handleBoardHeightChange
            }),
            // ---新增棋盘比例代码----------------
            // 新增的Proportion输入框
            h('span', {}, '  Proportion: '),
            h('input', {
              type: 'number',
              name: 'board-proportion',
              placeholder: 0.9,
              min: 0,
              max: 1,
              step: 0.1,
              value: proportion,
              // disabled: !emptyTree,
              onInput: this.handleInputChange.proportion
            })
            // ---------------------------------  
          )
        ),

        h(
          'p',
          {},
          h(
            'button',
            {type: 'submit', onClick: this.handleSubmitButtonClick},
            t('OK')
          ),
          ' ',
          h(
            'button',
            {type: 'reset', onClick: this.handleCancelButtonClick},
            t('Cancel')
          )
        )
      )
    )
  }

  // 添加阴影相关样式更新函数
  updateShadowStyles = () => {
    const root = document.documentElement
    const { shadowX, shadowY, shadowBlur, shadowLen } = this.state
  
    root.style.setProperty('--shadow-x', `${shadowX || 0}px`, 'important')
    root.style.setProperty('--shadow-y', `${shadowY || 0}px`, 'important')
    root.style.setProperty('--shadow-blur', `${shadowBlur || 0}px`, 'important')
    root.style.setProperty('--shadow-spread', `${shadowLen || 0}px`, 'important')
  }
  

  // 新增主题参数双向联动相关代码------------------------------------------
  componentWillUnmount() {
    // 移除事件监听
    setting.events.off(sabaki.window.id, 'change', this.handleThemeChange)
  }

  applyGameInfo = () => {
    if (window.__gobanInstance) {
      window.__gobanInstance.setProportion(this.state.proportion);
    }
  
    let emptyTree = this.props.gameTree.root.children.length === 0;
    let keys = [
      'blackName', 'blackRank', 'whiteName', 'whiteRank',
      'gameName', 'eventName', 'gameComment', 'date',
      'result', 'komi', 'shadowX', 'shadowY',
      'shadowBlur', 'shadowLen', 'proportion'
    ];
  
    let data = keys.reduce((acc, key) => {
      acc[key] =
        Array.isArray(this.state[key]) &&
        this.state[key].every(x => x == null)
          ? null
          : this.state[key];
      return acc;
    }, {});
  
    if (emptyTree) {
      data.handicap = this.state.handicap;
      data.size = this.state.size;
    }
  
    sabaki.setGameInfo(data);
    sabaki.closeDrawer();
  
    this.state.syncerEngines.forEach((syncerEngine, i) => {
      let playerSyncerId = null;
      if (syncerEngine != null) {
        let {syncer, engine} = syncerEngine;
        if (syncer == null) {
          syncer = sabaki.attachEngines([engine])[0];
        }
        playerSyncerId = syncer.id;
      }
  
      sabaki.setState({
        [i === 0 ? 'blackEngineSyncerId' : 'whiteEngineSyncerId']: playerSyncerId
      });
    });
  };
  // --------------------------------------------------------------

}
