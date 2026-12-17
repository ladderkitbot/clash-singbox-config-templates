// 链式代理：本机 → 入口节点 → 出口节点 → 网站
// 用在 Clash Verge Rev 的「扩展脚本」，或 Clash Party 的 JavaScript 覆写。
// 只改下面三行，再到代理组里选「两跳代理」。名字要和客户端里显示的一字不差，包括空格和表情符号。

const ENTRY = '入口节点名'
const EXIT = '出口节点名'
const MY_NODE = null // 出口是自己的服务器、订阅里没有时，把 null 换成这个节点，写法见 README

function main(config) {
  const groups = (config['proxy-groups'] = config['proxy-groups'] || [])
  const proxies = (config.proxies = config.proxies || [])
  const providers = config['proxy-providers'] || {}
  const sources = Object.keys(providers)
  const find = (list, name) => list.find((item) => item.name === name)
  const put = (group) => {
    const old = find(groups, group.name)
    old ? Object.assign(old, group) : groups.push(group)
  }
  // 代理集合里的节点，脚本看不到名字，用一个只收这个名字的组去找；找不到就断开，不要悄悄变成直连
  const pickFromSources = (name) => ({
    type: 'select',
    use: sources,
    filter: '^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '$',
    'empty-fallback': 'REJECT',
  })
  const usual = usualGroup(config)

  if (MY_NODE && !find(proxies, EXIT)) proxies.push({ ...MY_NODE, name: EXIT })
  const exit = find(proxies, EXIT)

  let problem = ''
  if (ENTRY === EXIT) problem = '入口和出口写成了同一个节点'
  else if (!sources.length && !find(proxies, ENTRY) && !find(groups, ENTRY)) problem = '找不到入口节点：' + ENTRY
  else if (!sources.length && !exit) problem = '找不到出口节点：' + EXIT

  if (problem) {
    // 名字对不上时断开，并把原因写成组名，在客户端里看得到；不要悄悄退回一跳
    put({ name: problem, type: 'select', proxies: ['REJECT'] })
    put({ name: '两跳代理', type: 'select', proxies: [problem] })
  } else {
    let dialer = ENTRY
    if (!find(proxies, ENTRY) && !find(groups, ENTRY)) {
      dialer = '两跳代理的入口'
      put({ name: dialer, ...pickFromSources(ENTRY) })
    }
    if (exit) {
      exit['dialer-proxy'] = dialer
      put({ name: '两跳代理', type: 'select', proxies: [EXIT] })
    } else {
      const expr = `(select(.name == ${JSON.stringify(EXIT)}) | .dialer-proxy) = ${JSON.stringify(dialer)}`
      for (const key of sources) {
        const override = (providers[key].override = providers[key].override || {})
        const list = (override['override-expr'] = override['override-expr'] || [])
        if (!list.includes(expr)) list.push(expr)
      }
      put({ name: '两跳代理', ...pickFromSources(EXIT) })
    }
  }
  usual.proxies = usual.proxies || []
  if (!usual.proxies.includes('两跳代理')) usual.proxies.push('两跳代理')
  return config
}

// 平时选节点的组：MATCH 规则用的那个组。它要是「漏网之鱼」这类，没有别的组用它、第一项又是另一个组，就取那一个
function usualGroup(config) {
  const groups = config['proxy-groups']
  const pick = (name) => groups.find((g) => g.name === name && g.type === 'select')
  const match = (config.rules || []).find((rule) => /^MATCH,/.test(rule))
  const last = match && pick(match.split(',')[1].trim())
  const used = last && groups.some((g) => (g.proxies || []).includes(last.name))
  const group = (last && !used && pick((last.proxies || [])[0])) || last || groups.find((g) => g.type === 'select')
  if (!group) throw new Error('订阅里没有能选节点的代理组')
  return group
}
