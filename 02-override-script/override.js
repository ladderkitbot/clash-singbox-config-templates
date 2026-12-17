// 覆写脚本：自己的规则排在最前，再按地区加自动选择的组。
// 用在 Clash Verge Rev 的「扩展脚本」，或 Clash Party 的 JavaScript 覆写。
// 只改下面几行。只写域名就是「这个域名和它的全部子域名」，也可以写完整规则，如 'DOMAIN-KEYWORD,github'。

const PROXY = ['example.com']
const DIRECT = ['example.org']
const REJECT = []
const REGIONS = { 香港: '香港|HK|Hong ?Kong', 台湾: '台湾|台灣|TW|Taiwan', 日本: '日本|JP|Japan', 新加坡: '新加坡|狮城|SG|Singapore', 美国: '美国|美國|US|USA|United ?States' }

// 有些订阅把「剩余流量」「到期时间」也写成一个节点，自动选择时要跳过它们
const NOT_NODE = '剩余|流量|到期|过期|重置|官网|套餐|客服'

function main(config) {
  const groups = (config['proxy-groups'] = config['proxy-groups'] || [])
  const rules = (config.rules = config.rules || [])
  const nodes = (config.proxies || []).map((p) => p.name)
  const providers = Object.keys(config['proxy-providers'] || {})

  const usual = usualGroup(config)
  const target = usual.name

  const toRule = (policy) => (item) => {
    if (!item.includes(',')) return `DOMAIN-SUFFIX,${item},${policy}`
    return /^IP-CIDR6?,/.test(item) ? `${item},${policy},no-resolve` : `${item},${policy}`
  }
  const mine = [
    ...REJECT.map(toRule('REJECT')),
    ...DIRECT.map(toRule('DIRECT')),
    ...PROXY.map(toRule(target)),
  ]
  config.rules = [...mine, ...rules.filter((rule) => !mine.includes(rule))]

  // 英文缩写前后不能是字母，免得 Russia、AUS 被当成美国
  const toFilter = (words) =>
    words.split('|').map((w) => (/^[A-Za-z]/.test(w) ? `(?<![A-Za-z])${w}(?![A-Za-z])` : w)).join('|')
  for (const [region, words] of Object.entries(REGIONS)) {
    const name = '自动-' + region
    const filter = toFilter(words)
    const hit = nodes.some((n) => new RegExp(filter, 'i').test(n) && !new RegExp(NOT_NODE).test(n))
    if (groups.some((g) => g.name === name) || (!hit && !providers.length)) continue
    groups.push({
      name,
      type: 'url-test',
      'include-all': true,
      filter: `(?i)${filter}`,
      'exclude-filter': NOT_NODE,
      url: 'https://www.gstatic.com/generate_204',
      interval: 300,
      tolerance: 50,
      'empty-fallback': 'REJECT', // 一个节点都没有时断开，不要悄悄变成直连
    })
    ;(usual.proxies = usual.proxies || []).push(name)
  }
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
