/*
 * @Author: xl000 2375578597@qq.com
 * @Date: 2024-01-04 12:13:22
 * @LastEditors: xl000 2375578597@qq.com
 * @LastEditTime: 2025-03-30 12:37:18
 * @FilePath: /Sabaki-master/test/gibTests.js
 * @Description: 这是默认设置,请设置`customMade`, 打开koroFileHeader查看配置 进行设置: https://github.com/OBKoro1/koro1FileHeader/wiki/%E9%85%8D%E7%BD%AE
 */
import assert from 'assert'
import {gib} from '../src/modules/fileformats/index.js'

describe('gib', () => {
  describe('parse', () => {
    it('should parse simple files', () => {
      let tree = gib.parseFile(`${__dirname}/gib/utf8.gib`)[0]

      assert.deepEqual(tree.root.data, {
        CA: ['UTF-8'],
        FF: ['4'],
        GM: ['1'],
        SZ: ['15'],
        KM: ['0'],
        PW: ['leejw977'],
        WR: ['10K'],
        PB: ['jy512'],
        BR: ['15K'],
        DT: ['2016-03-26'],
        HA: ['3'],
        AB: ['dp', 'pd', 'dd']
      })

      assert.deepEqual(
        [...tree.getSequence(tree.root.id)].map(node => node.data).slice(1, 5),
        [{W: ['pp']}, {B: ['nq']}, {W: ['qn']}, {B: ['no']}]
      )
    })

    it('should be able to detect encoding', () => {
      let tree = gib.parseFile(`${__dirname}/gib/gb2312.gib`)[0]
      assert.equal(tree.root.data.PB[0], '石下之臣')
    })
  })
})
