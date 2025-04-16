/*
 * @Author: xl000 2375578597@qq.com
 * @Date: 2024-01-04 12:13:22
 * @LastEditors: xl000 2375578597@qq.com
 * @LastEditTime: 2025-03-30 12:37:54
 * @FilePath: /Sabaki-master/test/ngfTests.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import assert from 'assert'
import {ngf} from '../src/modules/fileformats/index.js'

describe('ngf', () => {
  describe('parse', () => {
    it('should parse simple files', () => {
      let tree = ngf.parseFile(`${__dirname}/ngf/even.ngf`)[0]

      assert.deepEqual(tree.root.data, {
        CA: ['UTF-8'],
        FF: ['4'],
        GM: ['1'],
        SZ: ['15'],
        KM: ['7.5'],
        PW: ['LQC'],
        WR: ['9p'],
        PB: ['CYY'],
        BR: ['9p'],
        DT: ['2017-03-16'],
        RE: ['B+0.5']
      })

      assert.deepEqual(
        [...tree.getSequence(tree.root.id)].map(node => node.data).slice(1, 5),
        [{B: ['qd']}, {W: ['dd']}, {B: ['pq']}, {W: ['dp']}]
      )
    })
  })
})
