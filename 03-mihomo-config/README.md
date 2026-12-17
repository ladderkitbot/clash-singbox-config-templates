# mihomo 配置示例：一份能直接跑的 config.yaml

国内直连，其余走节点。只改一处：把 [config.yaml](config.yaml) 里 `proxy-providers` 下面的 `url` 换成你的订阅地址。

## 用法

```bash
mihomo -t -f config.yaml   # 先检查
mihomo -f config.yaml      # 再启动
```

然后把系统或浏览器的代理设成 `127.0.0.1:7890`。订阅要是 Clash 格式的，里面有 `proxies`。

## 为什么这样写

| 写法 | 原因 |
| :-- | :-- |
| 订阅写了 `proxy: DIRECT` | 不写时，下载订阅也按分流规则走，会走到还没有节点的组里，第一次就下载不到。订阅地址直连打不开的，先用别的办法把订阅内容存成 `~/.config/mihomo/providers/my.yaml`，再删掉这行 |
| 组里写了 `empty-fallback: REJECT` | 不写时，组里没有节点会改走直连，你看不出来 |
| `RULE-SET,cn-ip` 后面有 `no-resolve` | 不写时，内核会为了匹配这条规则去查域名，国外域名就会交给国内 DNS |
| 规则最后多一行 `MATCH,REJECT` | 节点没写 `udp: true` 时，内核会跳过 `MATCH,节点选择`；没有这一行，UDP 就直连出去 |
| 节点域名单独用 `proxy-server-nameserver` | 节点服务器的域名要先查到才能连，不能依赖代理 |
| `allow-lan: false`，控制接口只听 `127.0.0.1` | 同一网络里的别人用不了你的代理 |

规则集来自 [MetaCubeX/meta-rules-dat](https://github.com/MetaCubeX/meta-rules-dat)，经节点下载，每天更新一次。

## 测过什么

mihomo 1.19.32，macOS，2026-12-17：配置检查没有报错；国内域名直连，国外域名走节点；打开网页（TCP）时，国外域名没有在本机查 DNS；节点不支持 UDP 时，UDP 断开，不直连。**UDP 流量的域名会先用国内 DNS 查**，再从节点发出。测试时规则集换成了本机的小样本，真实规则集只核了地址能打开。**没有测虚拟网卡（`tun`）。** 更旧的内核没有测，先更新到 1.19.32 或更新的版本。

相关：[代理客户端里的 DNS 是怎么回事](https://ladderkit.dev/concept/dns-in-proxy-clients/)、[检测网站说 DNS 泄漏怎么办](https://ladderkit.dev/troubleshoot/dns-leak-detected/)。
