# sing-box 1.14 配置模板

国内直连，其余走节点，用的都是 1.14 的写法。网上的旧模板里，有几种写法 1.14 已经删掉，内核会直接拒绝启动。

## 用法

1. 复制 [config.json](config.json)。
2. 把「节点-1」「节点-2」换成你的节点。只有一个节点时，删掉另一个，并从 `outbounds` 的两个列表里去掉它的名字。
3. 检查：`sing-box check -c config.json`
4. 启动：`sudo sing-box run -c config.json`。虚拟网卡要管理员权限。

不想开虚拟网卡，就删掉 `type` 是 `tun` 的那一段，把系统代理设成 `127.0.0.1:7890`，这样不用 `sudo`。

## 旧模板在 1.14 上会怎样

| 旧写法 | 1.14 里 | 现在写成 |
| :-- | :-- | :-- |
| DNS 服务器写成 `"address": "https://…"` | 已删除 | `"type": "https", "server": "…"` |
| `type` 是 `dns` 的出站 | 已删除（1.13 起） | 规则里写 `"action": "hijack-dns"` |
| `type` 是 `block` 的出站 | 官方清单写已删除，1.14.9 实测还能启动 | 规则里写 `"action": "reject"` |
| 入站里写 `"sniff": true` | 已删除（1.13 起） | 规则里写 `"action": "sniff"` |
| 规则集里写 `download_detour` | 还能用，1.16 删除 | `http_clients` 加 `default_http_client` |
| DNS 规则里写 `strategy` | 还能用，1.16 删除 | 写在 `dns` 的最外层 |

依据是 sing-box 1.14.9 源码里的官方弃用清单，每一行都在 1.14.9 上试过。

## 第一次启动就退出

日志里有 `initial rule-set` 时，是规则集没下载到。这份配置经你的节点下载规则集，所以节点连不上，第一次就起不来。先核对节点的地址、端口和密码。

## 测过什么

sing-box 1.14.9，macOS，2026-12-17：配置检查没有报错，也没有弃用提示；国内网站直连，国外网站走节点；国外域名的 DNS 查询经节点，国内域名的直连查。**没有测虚拟网卡**，测试时用本机代理端口代替。

桌面版怎么装、怎么导入：[sing-box 桌面版第一次使用](https://ladderkit.dev/howto/sing-box-desktop-first-run/)。
