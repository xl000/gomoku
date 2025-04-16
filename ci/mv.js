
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