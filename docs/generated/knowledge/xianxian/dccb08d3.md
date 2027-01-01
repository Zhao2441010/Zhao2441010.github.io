---
title: "Nginx学习指南"
permalink: "/article/dccb08d3/"
layout: "KnowledgeLayout"
domain: "xianxian"
articleId: "dccb08d3"
created: "2026-12-15T17:19:47.752Z"
updated: "2026-12-15T17:20:27.263Z"
---
## Nginx 学习指南

> **同样是 404，为什么有时应该查静态文件，有时应该查 Spring Boot 的接口路径？** 先保留这个问题。到第 4 章，你能复现两种 404。读完第 5 章，你应该能在改配置之前就预测哪一行日志会变。

| 学习阶段 | 这一遍要解决的问题 |
|---|---|
| [1 先学需求](#s1) · [2 底层表示](#s2) | 多加一层 Nginx 到底省了谁的时间，又占用了谁的资源？ |
| [3 结构](#s3) · [4 如何使用](#s4) | 一条请求由谁推进，走哪条路径，怎样亲眼验证？ |
| [5 总结操作在底层的对应](#s5) · [6 发展优化](#s6) | 换一个业务需求，能否自己推导该改变哪一层？ |
| [7 指令接口](#s7) · [8 规范使用与事故恢复](#s8) | 查默认值、选指令、找错、回滚。 |

**阅读范围**　以开源 Nginx 1.30.9 为实验基线。架构部分采用典型 Linux 部署。第 4 章用 Windows PowerShell 和官方 ZIP 包在本机完成实验，不需要先安装 JDK 或创建 Java 项目。实验里两个 HTTP 端口模拟两台 Spring Boot 实例，随后再换成真实应用。只有标为“实测”的结果来自本次运行，带证书、缓存目录或额外协议的配置为独立扩展示例。

<a id="s1"></a>
## 1. 先学需求

### 1.1 从一个图书查询项目开始

假设你写了一个 Spring Boot 项目。浏览器先下载首页，再加载封面、脚本，最后请求 `GET /api/books?page=2`。最初一个 Java 进程就能全部处理。只要容量够，这样部署完全可行。

后来用户越来越多。有人用慢速网络下载封面，有人上传书评附件，有人只是打开网页后暂时不操作。这些连接都占用一定的内存和系统资源，其中许多时间花在等网络。与此同时，真正需要 Java 查询数据库的，只有一部分请求。

再开一台 Java 实例，马上又有新问题。浏览器应该找哪台？如果发布新版要停一台，难道让所有前端都改地址？如果某个接口耗时很长，简单地把请求次数平分，真的能让两台机器同样忙吗？

于是我们在项目入口增加一层，让浏览器始终访问一个地址。入口接收连接，读懂请求，能自己处理的直接回答，需要业务逻辑的再选择后端。这个入口由 Nginx 承担。

```text
浏览器 ── HTTP 请求 ──▶ Nginx  127.0.0.1:18080
                         │
                         ├── /healthz          → 直接回答 edge ok
                         ├── / 或 /cover.png   → 本地文件
                         └── /api/books?page=2 → books 上游组
                                                  ├── 127.0.0.1:8081
                                                  └── 127.0.0.1:8082
```

**下游**指向发起本次请求的客户端，**上游**指向 Nginx 为取得答案而访问的服务。对于浏览器，Nginx 扮演服务器。对于 Spring Boot，Nginx 又扮演 HTTP 客户端。两段网络通信可以各自选择协议、连接和等待时间。

### 1.2 从需求推导第一版设计

| 需求 | 想到的办法 | Nginx 里的具体表示 |
|---|---|---|
| 很多人连着，真正有数据的人很少 | 先记下每个人处理到哪一步，谁能继续就处理谁 | 连接对象、读写事件、定时器、Worker 事件循环 |
| 图片不必经过 Java | 看到资源路径，直接查本地文件 | `location`、`root`、静态文件处理模块 |
| 浏览器只记一个入口 | 入口代表客户端再请求后端 | HTTP 代理模块、上游连接 |
| 两台服务共同处理查询 | 维护一组可选实例，每次选一个 | `upstream`、调度算法、失败记录 |
| 上传慢、下载慢 | 两个方向分开暂存数据，尽可能让快的一端先做完 | 请求体缓冲、响应缓冲、临时文件 |
| 大家都在查同一份公共榜单 | 给答案起一个可复用的键，规定有效期 | 缓存键、共享索引、缓存文件 |
| 修改规则时仍要处理已有请求 | 让新旧两批进程交接 | Master、配置周期、新旧 Worker |

Nginx 的[早期架构设计](https://aosabook.org/en/v2/nginx.html)与高并发网站、C10K 问题密切相关。C10K 关心一台机器怎样同时维持约一万条连接。**同时连着一万人、每秒处理一万条请求、同时执行一万次数据库查询，是三个不同的指标。** 第 6 章再区分真实历史和本项目的学习次序。

### 1.3 先纠正一个容易记错的模型

“前台先把请求拼完，再交给服务器”能帮助理解默认的上传缓冲。换成一条没有请求体的 GET，根本没多少内容要拼。换成实时进度推送，如果等整个响应结束才发给客户端，用户就失去了实时进度。

更通用的理解是，**Nginx 分开管理客户端和上游的通信进度，根据路由与缓冲策略决定何时读、何时转发、何时等下一次事件。** 多加一层也有代价，例如上游连接、内存、磁盘临时文件和额外转发时间。要结合实际瓶颈判断收益。

<a id="s2"></a>
## 2. 底层表示与具体处理细节

### 2.1 一条连接与一次请求，各自代表什么？

先看 HTTP/1.1。操作系统维护 TCP 连接，应用通过 Socket 读写它。在 Linux 上，进程用一个整数文件描述符（fd）指代已经打开的套接字或文件。监听套接字负责等新连接。接受连接后，Worker 得到另一个用于和具体客户端通信的套接字。

```text
Worker 内的示意编号
fd 6    监听 18080，继续接新连接
fd 21   已连接浏览器 A，正在读请求头
fd 22   已连接浏览器 B，等待它发送下一条请求
fd 35   已连接 Java 8081，正在等查询结果
```

同一条持久连接上，浏览器 A 可以先请求首页，再请求书单。请求结束可以销毁本次请求的临时数据，保留连接供下一次使用。反过来，处理一次代理请求时又可能同时占用下游、上游两个连接。HTTP/2 进一步允许一条连接上同时存在多个请求流。

### 2.2 Nginx 从报文里读出了什么？

```http
GET /api/books?page=2 HTTP/1.1
Host: localhost:18080
Accept: application/json

```

这条消息的请求行给出方法、请求目标和协议版本，后面是请求头，空行结束头部。上传时后面还可能有请求体。TCP 提供有序字节流，一次读取可能只拿到半行，也可能已经顺带读到了部分请求体。解析器需要记住上次停在哪。

| 信息 | 实验中的值 | 用途 |
|---|---|---|
| `$request_method` | `GET` | 判断请求语义 |
| `$http_host` / `$host` | `localhost:18080` / `localhost` | 原始 Host 字段与 Nginx 选出的主机名，后者有回退规则 |
| `$request_uri` | `/api/books?page=2` | 原始请求 URI，含参数 |
| `$uri` | `/api/books` | 当前规范化路径，可能在内部跳转后改变 |
| `$args` / `$arg_page` | `page=2` / `2` | 当前参数串、单个参数 |
| `$server_port` | `18080` | 接受这条请求的本地端口 |

返回方向通常有状态码、响应头和响应体。比如 `200`、`Content-Type: application/json`、一段图书列表。Nginx 可以自己生成响应，也可以把从上游得到的响应经过过滤后送回去。

### 2.3 非阻塞 I/O 与事件循环怎样配合

假设 A 的请求头只到了一半，B 的首页已经可以返回。若一个执行线程卡在 A 的读取上，它暂时不能替 B 做事。用非阻塞套接字读取 A 时，如果暂时没有更多数据，系统会给出类似 `EAGAIN` 的结果。Worker 记住 A 的进度，转头处理 B。

| 容易混淆的概念 | 它实际回答的问题 |
|---|---|
| 阻塞 / 非阻塞 | 这次调用暂时做不了，调用线程会睡在这里，还是先返回？ |
| I/O 多路复用 | 有很多连接时，怎样一次等待其中能继续读写的那些？ |
| 就绪通知 / 完成通知 | 得到的是“现在可以尝试读写”，还是“此前提交的读写已经完成”？ |
| 同步 / 异步 | 在这里关注谁完成具体 I/O、完成结果怎样交还。事件驱动的程序也可以在收到就绪通知后自己调用同步的非阻塞读写。 |

Linux 常用 `epoll`。内核记录感兴趣的事件，Worker 使用 `epoll_wait` 等待一批就绪通知。**整个 Worker 可以在没有事做时等待，关键是它不会只为某个慢客户端等在那里。** 可读也可能表示对端关闭或发生错误，处理器必须看实际读写结果。

```text
时间     A 上传封面               B 访问首页             Worker 下一步
 t0      到了半个请求头                                   保存进度，等 A 可读
 t1                              请求头到齐              查找首页并发送
 t2      头部完整，开始收正文                              读取可用字节，安排超时
 t3                              已收到首页              继续处理其他连接
 t4      正文收齐                                        按默认策略转发给 Java
```

这解释了高并发连接的来源，也解释了上限。若某个模块在 Worker 主循环里做很长的 CPU 运算或阻塞式操作，其他就绪连接仍要排队。Windows 官方版采用 `select` 或 `poll`，可以用来学配置，不能用它的测试结果推导 Linux 上的 epoll 性能。

### 2.4 在源码中，进度究竟存在哪里？

下面是阅读源码的索引。先记住每个对象的职责，等遇到具体疑问再去看字段。

| C 结构 | 保存的信息 | 生命周期或作用 |
|---|---|---|
| `ngx_cycle_t` | 当前一代配置、监听资源、日志等 | 启动或重载时建立新一代运行环境 |
| `ngx_connection_t` | 套接字、读写事件、关联数据 | 描述一端连接，可能跨越多次请求 |
| `ngx_event_t` | 是否就绪、是否超时、下一步调用哪个处理函数 | 让 Worker 知道何时从哪里继续 |
| `ngx_http_request_t` | 方法、URI、请求头、阶段、模块上下文等 | 一次 HTTP 请求的核心状态 |
| `ngx_http_upstream_t` | 选中的对端、上游请求与响应处理状态 | 本次请求访问上游时使用 |
| `ngx_buf_t` / `ngx_chain_t` | 内存或文件的一段数据，以及把多段串起来的链 | 记录哪段还没发完，支持部分写入 |
| `ngx_pool_t` | 一批生命周期相近的临时分配 | 例如请求结束后统一回收请求级内存 |

例如要发 8 KiB，这次套接字只接收了 3 KiB。缓冲区记录尚未发出的 5 KiB，等待下一次可写事件。**保存了进度，下一轮才有可能继续。** 这也说明为什么写了一次不代表客户端已经收到完整响应。

### 2.5 缓冲、缓存和连接复用分别省什么？

| 机制 | 数据从哪来 | 什么时候用 | 减少了什么 |
|---|---|---|---|
| 请求体缓冲 `proxy_request_buffering` | 客户端上传的数据 | 同一次请求转给上游 | 默认先收全请求体，后端少等慢上传 |
| 响应缓冲 `proxy_buffering` | 上游返回的数据 | 同一次响应发给客户端 | 在空间允许时尽早读出上游数据，降低慢下载对上游的拖累 |
| 代理缓存 `proxy_cache` | 符合规则的上游响应 | 后续等价请求 | 命中时可跳过一次上游计算与传输 |
| 上游连接复用 `keepalive` | 空闲上游连接 | 后续选中相应上游时 | 可省去新建连接的开销，仍需取得新的业务结果 |

两个方向的缓冲默认都开启。响应缓冲允许边收边发，空间不足时还可能借助临时文件。若下游长期太慢、可用缓冲耗尽，上游仍会受到影响，这种较慢一端限制较快一端的现象叫**背压**。

> **自己算一次。** 10 MiB 的上传在 1 MiB/s 的链路上约需 10 秒。开启请求体缓冲后，这十秒主要由入口等待。关闭它，后端可以更早开始处理，但上游连接也可能被占用十秒。两种方案都没有凭空缩短客户端上传数据的时间。

本章参考 [开发者指南中的连接、事件和内存池](https://nginx.org/en/docs/dev/development_guide.html)、[代理模块](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) 与 [Windows 官方说明](https://nginx.org/en/docs/windows.html)。

<a id="s3"></a>
## 3. 结构

### 3.1 从进程看，谁管理规则，谁处理请求？

```text
Master    读配置、准备监听资源、管理 Worker、组织重载
  ├── Worker 1    连接集合 + 事件循环 + 定时器 + 请求状态
  ├── Worker 2    连接集合 + 事件循环 + 定时器 + 请求状态
  └── 按需启动    缓存管理、缓存加载等辅助进程
          ↕
   按模块配置的共享内存区，例如请求速率计数、缓存键索引
```

典型 Linux 部署中，Worker 自己接受连接和处理请求。Master 负责进程管理，无需为每个 HTTP 请求做一次分发。不同 Worker 的普通内存相互独立。比如每个 Worker 有自己的空闲上游连接缓存。想让多个 Worker 共用一组计数，需要模块提供相应的共享内存机制。

**估算连接预算。** 假设一个 Worker 可用 512 个连接槽，当前有 180 条正在代理的 HTTP/1.1 请求，每条单独占一对连接，另有 80 条下游空闲连接、8 条上游空闲连接。仅这些就用了 `180 × 2 + 80 + 8 = 448` 个槽位。还要留出监听和其他开销，并检查系统文件描述符上限。`worker_connections` 无法直接换算成每秒请求数。

### 3.2 从配置看，谁决定请求走哪边？

```text
main
├── events                         事件与连接容量
├── http                           HTTP 公共配置
│   ├── upstream books             定义可选后端
│   │   ├── server ...:8081        一个后端成员
│   │   └── server ...:8082        另一个成员
│   └── server                     对外的虚拟主机
│       ├── listen / server_name    本地地址、端口与主机名
│       ├── location /             本地静态文件
│       └── location /api/         proxy_pass 引用 books
└── stream                         可选的 TCP/UDP 处理，与 http 同级
```

`http` 里面的 `server { … }` 表示站点，`upstream` 里面的 `server 地址;` 表示一个候选后端。同一个单词在不同上下文里交给不同模块解释。

Nginx 在加载配置时展开 `include`，按指令名找到对应模块，验证参数和上下文，构建并合并各层配置，准备名称与路径查找结构。之后处理请求时按需取已生成的配置，并求出 `$uri` 等变量的当前值。配置文件的书写顺序只在特定地方决定执行顺序，例如同层的正则匹配和同组的重写规则。

**配置继承也由各模块决定。** 例如上层写了三条 `proxy_set_header`，下层自己只写一条，同类的上层三条不会自动追加。常用办法是把需要一起发送的请求头放在同一个片段，在每个相关位置 `include`。

### 3.3 从请求看，先选站点，再选路径

1. 连接落到某个本地 IP 和端口，先确定候选站点。该监听地址的 `default_server` 在名称没有匹配时兜底。
2. HTTPS 在读取普通 HTTP 请求头前已有 TLS 握手，SNI 能帮助选择证书。普通 HTTP 请求再依据目标主机名匹配 `server_name`。写了域名还要有 DNS 或本机解析指向这个入口。
3. 在选中的站点中，用当前规范化 URI 查找 `location`。`?page=2` 不参加路径匹配。内部重定向可能使这一过程再次发生。

同一层、没有嵌套时，可按下面顺序手算。

```text
精确匹配 = 命中？ ──是──▶ 立即使用
       │否
       ▼
记住最长的前缀匹配 ──该前缀带 ^~──▶ 使用该前缀
       │否则
       ▼
按书写顺序试正则 ~ 或 ~* ──命中──▶ 使用第一条命中的正则
       │没有命中
       ▼
使用先前记住的最长前缀（若有）
```

`~` 区分大小写，`~*` 忽略大小写。`^~` 修饰前缀。若有多层嵌套，查找会涉及各层前缀和正则，先把新手项目的规则平铺更易验证。

### 3.4 从模块看，请求怎样走完一生？

| 阶段 | 本项目在做什么 | 可以在何处提前结束 |
|---|---|---|
| 接受连接、解析请求 | 收到方法、路径、Host，找到站点 | 格式不正确可能返回 400 |
| 站点重写、查找位置、位置重写 | 确定当前 URI 和有效配置 | `return` 可直接结束，`rewrite ... last` 可重新查找 |
| 访问前、访问控制 | 做速率与并发限制、访问权限判断 | 可返回 429 或 403 |
| 内容生成前 | `try_files` 尝试文件或决定回退路径 | 可跳到其他 URI，或直接给 404 |
| 内容处理 | 静态模块读文件，或代理模块发起上游请求 | 上游连接异常可能产生 502 |
| 响应头与响应体过滤 | 设置响应头、按条件压缩、发送数据 | 过滤器可随每批数据多次参与 |
| 完成与日志 | 记录状态和耗时，回收本次请求资源 | 空闲连接可能留下继续使用 |

这是为理解而合并的流程。过滤器在产生输出时参与，日志在结束时记录。`return 200` 可以在重写阶段就结束，所以给这种测试位置加一条稍后才执行的 `limit_req`，未必能测到限流。第 4 章把限流放在实际代理位置。

**源码阅读路线**　从 [官方源码树](https://github.com/nginx/nginx/tree/release-1.30.9/src) 先看 `event/ngx_event.c` 的 `ngx_process_events_and_timers`，再看 `http/ngx_http_request.c` 怎样读请求行和头部。沿 `http/ngx_http_core_module.c` 的 `ngx_http_core_run_phases` 看阶段推进，最后对比 `http/modules/ngx_http_static_module.c` 与 `http/modules/ngx_http_proxy_module.c`。当某阶段要等待网络时，它会安排后续处理，控制权回到事件循环。

本章参考 [官方请求处理示例](https://nginx.org/en/docs/http/request_processing.html)、[HTTP 核心模块](https://nginx.org/en/docs/http/ngx_http_core_module.html)、[开发者指南的 HTTP Phases](https://nginx.org/en/docs/dev/development_guide.html#http_phases)。

<a id="s4"></a>
## 4. 如何使用

### 4.1 在本机搭好能观察的最小项目

用 [官方 Windows 下载页](https://nginx.org/en/download.html) 的 ZIP 解压到独立的练习目录。在 **包含 nginx.exe 的目录**打开 PowerShell。下面使用单独的 `conf/guide.conf` 和 `logs/guide.pid`，保留发行包原配置。所有实验监听都限制在本机回环地址。

先确认 18080、8081、8082 没被其他项目占用。若占用，换一组空闲端口，并同步修改配置与访问命令。已有 Java 实例时可直接跳到 4.5。

```powershell
.\nginx.exe -v
.\nginx.exe -V
New-Item -ItemType Directory -Path html/guide -Force
Set-Content -LiteralPath html/guide/index.html -Encoding ascii -Value '<h1>Book shelf</h1>'
```

把下面的**完整配置**保存为 `conf/guide.conf`，使用 UTF-8 无 BOM 或 ASCII。`include mime.types` 相对配置所在目录找文件，`html/guide` 和日志路径按运行前缀解析。末尾 MOCK 部分只负责模拟两台返回自身端口的后端。

```nginx
worker_processes 1;
pid logs/guide.pid;
error_log logs/guide-error.log notice;

events {
    worker_connections 512;
}

http {
    include mime.types;
    default_type application/octet-stream;
    log_format route 'id=$request_id host=$host "$request" uri=$uri '
                     's=$status rt=$request_time up=$upstream_addr '
                     'us=$upstream_status ct=$upstream_connect_time '
                     'ht=$upstream_header_time ut=$upstream_response_time';
    access_log logs/guide-access.log route;

    upstream books {
        server 127.0.0.1:8081;
        server 127.0.0.1:8082;
        keepalive 8;
    }

    server {
        listen 127.0.0.1:18080 default_server;
        server_name localhost 127.0.0.1;
        root html/guide;
        add_header X-Request-ID $request_id always;

        location = /healthz {
            default_type text/plain;
            return 200 "edge ok\n";
        }

        location = /api { return 308 /api/$is_args$args; }

        location ^~ /api/ {
            proxy_pass http://books;
            proxy_http_version 1.1;
            proxy_set_header Connection "";
            proxy_set_header Host $host;
            proxy_set_header X-Request-ID $request_id;
            proxy_set_header X-Forwarded-For $remote_addr;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_set_header X-Forwarded-Port $server_port;
            proxy_connect_timeout 2s;
            proxy_read_timeout 15s;
            proxy_next_upstream error timeout;
            proxy_next_upstream_tries 2;
        }

        location / { try_files $uri $uri/ =404; }
    }

    # BEGIN MOCK
    server {
        listen 127.0.0.1:8081;
        listen 127.0.0.1:8082;
        server_name localhost;
        access_log logs/guide-backend.log route;
        default_type text/plain;
        location = /api/books {
            return 200 "port=$server_port path=$request_uri id=$http_x_request_id\n";
        }
        location / { return 404 "backend path=$request_uri\n"; }
    }
    # END MOCK
}
```

```powershell
.\nginx.exe -t -c conf/guide.conf
if ($LASTEXITCODE -eq 0) {
    Start-Process -FilePath .\nginx.exe -ArgumentList '-c','conf/guide.conf' -WindowStyle Hidden
}
```

`-t` 核对语法并尝试打开引用的文件。启动后仍要实际访问，确认端口绑定和后端可达。以下命令分别执行，不要把停机命令也一起粘贴。

```powershell
curl.exe -i 'http://127.0.0.1:18080/'
curl.exe -i 'http://127.0.0.1:18080/healthz'
1..4 | ForEach-Object { curl.exe -sS 'http://127.0.0.1:18080/api/books?page=2' }
Get-Content -LiteralPath logs/guide-access.log -Tail 6
```

**Windows 版 1.30.9 实测**　首页返回 `<h1>Book shelf</h1>`，探活接口返回 `edge ok`。四次书单查询依次如下，省略每次都不同的请求 ID。

```text
port=8081 path=/api/books?page=2
port=8082 path=/api/books?page=2
port=8081 path=/api/books?page=2
port=8082 path=/api/books?page=2
```

这证明请求按预期到达两处监听端口，路径和参数均保留。两个模拟端口共用同一个 Nginx 实例，只能验证 HTTP 路由与调度。它们没有模拟 JVM、数据库或两台物理机的故障隔离。

### 4.2 沿着三条路观察一次完整请求

**路径 A，直接回答。** `GET /healthz` 命中精确位置，`return` 直接产生 200。日志 `up=-` 表明没选择上游。它只能证明入口能接收并回答这条请求，无法证明数据库正常。

**路径 B，读文件。** `GET /` 在本地查目录，默认首页模块找到 `index.html` 后触发内部跳转。实测日志是 `"GET / HTTP/1.1" uri=/index.html s=200 up=-`。客户端请求行没变，Nginx 当前处理的 URI 已经改变。

**路径 C，动态代理。** 手推 `GET /api/books?page=2` 的生命周期。

1. Worker 收到读取事件，解析请求行与 Host，选中 18080 对应的虚拟主机。
2. 用 `/api/books` 选中 `^~ /api/`。参数 `page=2` 随请求保留。这里没有上传正文需要等待。
3. 代理模块找到 `books` 组，调度器选出 8081。若有合适的空闲连接就复用，否则新建连接。重组上游请求头，传入本次 `X-Request-ID`。
4. 等上游响应时，Worker 还能推进其他请求。8081 返回 200 和正文，代理模块解析上游响应头，输出过滤器给浏览器加上同一个请求 ID。
5. 数据发完，记录状态、上游和耗时。符合条件的上游连接归还空闲连接缓存。客户端的长连接也可以等待下一次请求，两边分别管理。

**练习**　用 `curl.exe -i` 再请求一次图书接口。比较响应头 `X-Request-ID`、正文的 `id=` 和入口日志的 `id=`。三处相同，就能把浏览器看到的答案与一次上游调用对应起来。

### 4.3 静态资源、虚拟主机与路径匹配

`root` 将完整路径接在根目录后，`alias` 在常见前缀位置中用目标目录替换匹配到的前缀。以下两个位置可以放入主站点的 `server` 中。

```nginx
location /covers/ { root html/guide; }
location /images/ { alias html/guide/covers/; }
```

| 请求 | 计算方式 | 实际路径 |
|---|---|---|
| `/covers/a.png` | `html/guide` + `/covers/a.png` | `html/guide/covers/a.png` |
| `/images/a.png` | `html/guide/covers/` + `a.png` | 同一个文件 |

`try_files $uri $uri/ =404` 按当前路径映射依次检查文件、目录，均不存在才返回 404。Vue 或 React 的前端路由可把最后一项换成 `/index.html`，前提是首页确实存在，且 `/api/` 由独立位置处理。否则 API 拼错时，前端可能收到一页 HTML 和状态 200。

**同端口部署第二个站点。** 在 `http` 下另加以下同级块。测试时用 `curl.exe -H "Host: docs.test" http://127.0.0.1:18080/`，不需要修改本机 hosts。

```nginx
server {
    listen 127.0.0.1:18080;
    server_name docs.test;
    location / { return 200 "docs site\n"; }
}
```

**匹配小测。** 假设主站又加了 `location ~* \.js$ { ... }`。`/api/app.js` 仍走带 `^~` 的 API 前缀。`/app.js?v=1` 命中正则。`/api` 没有末尾斜杠，实验使用 `location = /api` 明确跳转到 `/api/`，`$is_args$args` 保留参数。`/apix` 不属于 `/api/`。

### 4.4 为什么 `proxy_pass` 多一个斜杠就会变成 404？

**先确认后端的接口约定。** 若 Java Controller 映射的是 `/api/books`，就要保留 `/api`。若 Java 只认 `/books`，则入口可以去掉这个前缀。

固定请求 `/api/books?page=2`，固定普通前缀位置 `location /api/`。下表假设未使用变量或额外重写。

| 指令 | 上游收到的 URI | 推导方法 |
|---|---|---|
| `proxy_pass http://books;` | `/api/books?page=2` | 未指定替换 URI，普通情况下原样传递 |
| `proxy_pass http://books/;` | `/books?page=2` | 用 `/` 替换 `/api/` |
| `proxy_pass http://books/v1/;` | `/v1/books?page=2` | 用 `/v1/` 替换 `/api/` |
| `proxy_pass http://books/v1;` | `/v1books?page=2` | `/v1` 和剩余的 `books` 直接相接 |

**实测对照。** 将实验配置的 `proxy_pass http://books;` 改为带末尾斜杠的写法，检查并重载。注意请求仍发到入口相同的 URI。

```powershell
.\nginx.exe -t -c conf/guide.conf
if ($LASTEXITCODE -eq 0) { .\nginx.exe -c conf/guide.conf -s reload }
curl.exe -i 'http://127.0.0.1:18080/api/books?page=2'
```

```text
带斜杠       s=404 up=127.0.0.1:8081 us=404   响应 backend path=/books?page=2
去掉后重载   s=200 up=127.0.0.1:8081 us=200   响应 port=8081 path=/api/books?page=2 …
```

两次日志入口的 `uri` 都是 `/api/books`。只看入口 URI 无法得知上游收到的路径，还得看上游日志或本例的回显。还原原配置再继续。正则位置、命名位置、带变量的 `proxy_pass` 或 `rewrite ... break` 有不同规则，查 [proxy_pass 的 URI 规则](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass) 后再推导。

### 4.5 接入真实 Spring Boot 项目

**正向代理**代表客户端访问由客户端选择的目标，常见于受控的出站网络。**反向代理**代表服务端接收请求，客户端只知道入口，入口按站点和路径决定上游。本项目的 `proxy_pass` 实现后者。

先用 `.\nginx.exe -c conf/guide.conf -s quit` 优雅退出练习实例，等 8081 和 8082 释放。去掉配置中 `BEGIN MOCK` 至 `END MOCK` 的整个模拟块。在已有 Spring Boot Web 项目中放入以下示意 Controller，需在应用扫描包内。若原项目已有相同映射，沿用原接口即可。

```java
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.*;

@RestController
class BookController {
    @GetMapping("/api/books")
    Map<String, Object> books(
            @RequestParam(name = "page", defaultValue = "1") int page,
            @RequestHeader(name = "X-Request-ID", defaultValue = "direct") String id,
            @Value("${server.port}") int port) {
        return Map.of("page", page, "port", port, "id", id);
    }
}
```

在两个终端分别启动同一份可执行 JAR，文件名替换成实际产物。

```powershell
java -jar books.jar --server.address=127.0.0.1 --server.port=8081
java -jar books.jar --server.address=127.0.0.1 --server.port=8082
```

先直连验证两端的 `/api/books?page=2`，再按 4.1 检查并启动 Nginx。预期 JSON 里的 `page` 为 2，`port` 显示实际响应的实例，`id` 对应响应头。若项目还设置了应用上下文路径，应把它也计入路径推导。

**请求头为什么这样传？** 默认代理会重设 Host。自 1.29.7 起，默认不向上游发送 Connection 字段。实验显式写出 `proxy_http_version 1.1` 和清空 Connection 的配置，便于对照旧版。示例用 `$host` 传站点名，用 `$server_port` 单独传入口端口。实验假定客户端直接连到 Nginx，用 `$remote_addr` 写入来源地址。若前面另有受信任的负载均衡器，应先按实际代理链确定可信来源与应用的转发头策略。应用生成外部绝对链接时还要核对协议、域名与端口。

### 4.6 分配工作、失败与重试

配置 `books` 的两台实例都健康且权重相同，默认加权轮询在实验里表现为交替处理。在实际负载中，连接数、请求耗时和机器能力可能不同。

| 业务情况 | 放在 upstream 中的选择 | 代价与观察点 |
|---|---|---|
| 同类短请求、性能相近 | 默认轮询 | 分配次数接近，耗时仍可能差很多 |
| 8081 容量约为 8082 的两倍 | 在 8081 的 server 行加 `weight=2` | 长期目标约 2∶1，以延迟与错误率检验 |
| 长短任务混合 | 在成员和 keepalive 前写 `least_conn;` | 按活动连接和权重选择，无法直接读出 JVM 或数据库负荷 |
| 希望来源地址相近的请求落在同一端 | `ip_hash;` | 多人共用出口可能集中，不宜依靠它保证会话正确性 |
| 按资源键固定分配 | `hash $uri consistent;` | 变更成员时减少键迁移，热门 URI 仍可能过热 |

```nginx
# 用这一组替换原 upstream，避免同名重复定义
upstream books {
    least_conn;
    server 127.0.0.1:8081 max_fails=2 fail_timeout=10s;
    server 127.0.0.1:8082 max_fails=2 fail_timeout=10s;
    keepalive 8;
}
```

在 10 秒窗口里发生 2 次符合条件的失败，相应成员可被暂时视为不可用 10 秒。这是**被动判断**，依赖实际流量。只有一个成员的组对这些参数有例外。多 Worker 需要按需求考虑 `zone` 共享上游运行状态。

`proxy_next_upstream error timeout;` 决定哪些失败可以换一台，`proxy_next_upstream_tries 2;` 把总尝试次数限制到两次，包含第一次。已经向客户端发出部分响应后，通常不能悄悄换一份完整结果。创建订单等有副作用的操作还要由业务处理幂等问题。**客户端超时，并不能证明后端没有执行成功。**

### 4.7 文件上传、实时推送和 WebSocket

下列片段分别放进主站点，独立位置不会自动继承相邻 `/api/` 的转发头。真实项目应提取公共头并在相关位置包含。实验模拟端没有这些业务接口。

```nginx
location = /api/upload {
    client_max_body_size 20m;
    proxy_request_buffering on;
    proxy_pass http://books;
}

location = /api/events {
    proxy_pass http://books;
    proxy_buffering off;
    proxy_cache off;
    gzip off;
    proxy_read_timeout 90s;
}
```

上传的 `20m` 是整个请求体的上限，multipart 还有附加字节，Spring Boot 也有自己的限制。SSE 是持续发送事件的 HTTP 响应。关闭响应缓冲有助于及时看到事件，应用也要及时刷新输出。`90s` 限制两次读取上游数据之间允许的间隔，整条流可以持续更久。

WebSocket 的经典 HTTP/1.1 升级要显式传递逐跳的升级头。下面第一段放入 `http`，第二段放入入口 `server`。

```nginx
# http 内
map $http_upgrade $connection_upgrade {
    default upgrade;
    ''      close;
}

# server 内
location /ws/ {
    proxy_pass http://books;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection $connection_upgrade;
    proxy_read_timeout 90s;
}
```

上游接受升级并返回 `101` 后，两边交换的是长时间双向传输的数据。用应用心跳配合空闲超时，并考虑发布期间客户端如何重新连接。普通 GET 的轮询结果无法代表长连接的负载分布。

### 4.8 公共缓存与 Gzip 压缩

场景是**所有人看到相同结果**的公开图书榜单。下面用 Linux 示例目录，确保运行用户可以写入。先在 `http` 中定义缓存和压缩。

```nginx
proxy_cache_path /var/cache/nginx/books levels=1:2 keys_zone=public_books:10m
                 max_size=500m inactive=30m;
gzip on;
gzip_min_length 1024;
gzip_types text/css application/javascript application/json;
gzip_vary on;
```

再在入口 `server` 为这一条公共接口配置缓存。

```nginx
location = /api/public/top {
    proxy_pass http://books;
    proxy_cache public_books;
    proxy_cache_key "$scheme|$host|$request_uri";
    proxy_cache_valid 200 30s;
    proxy_cache_lock on;
    proxy_cache_bypass $http_authorization $http_cookie;
    proxy_no_cache $http_authorization $http_cookie;
    add_header X-Cache $upstream_cache_status always;
    add_header X-Request-ID $request_id always;
}
```

- **先查复用。** 缓存键区分协议、站点、原始 URI 与参数。第一次符合条件时可能为 `MISS`，后续才可能 `HIT`。`proxy_cache_lock` 可减少同一个缺失键被并发回源填充。`keys_zone` 主要放索引等元数据，响应内容放在磁盘。
- **区分三个时间或容量条件。** 示例给 200 响应设 30 秒有效期。上游缓存头可影响实际有效期。`inactive=30m` 表示长期无人访问时清理，`max_size` 是缓存文件总量的管理目标。
- **先核对谁能共享答案。** 个性化书架、用户权限、语言等都会影响响应。仅当接口契约保证公共内容可共享时才用这段。不要为了提高命中率忽略应用的私有缓存指示。
- **再看传输。** Gzip 在支持压缩的客户端与适合的响应上减少字节，换来 CPU 消耗。用 `curl.exe -i -H "Accept-Encoding: gzip"` 配合实际 URL 检查响应头。压缩不会省掉原先的数据库查询。

### 4.9 限制产生请求的速度与同时处理的数量

```nginx
# http 内
limit_req_zone $binary_remote_addr zone=book_rate:10m rate=5r/s;
limit_conn_zone $binary_remote_addr zone=book_active:10m;

# 已有 location ^~ /api/ 内加入以下指令，保留原代理设置
limit_req zone=book_rate burst=10 nodelay;
limit_req_status 429;
limit_conn book_active 8;
limit_conn_status 429;
```

第一组按地址控制长期速率，`burst=10 nodelay` 允许额度内的突发立即通过，已借用的额度仍要随时间恢复。第二组限制同一键上正在处理的请求。请求头读完后才计入这一限制，HTTP/2、HTTP/3 中并发请求会分别计数。多位用户共用出口时可能相互影响。上线前可用 `limit_req_dry_run on;` 和 `limit_conn_dry_run on;` 观察预期影响，再决定阈值。

### 4.10 HTTPS 终止与重定向

面向浏览器的入口完成 TLS 握手和解密，再按普通 HTTP 规则选择内容。以下是独立的域名示例，需先有有效证书、证书链和私钥，假设 `http` 已定义 `books`。

```nginx
server {
    listen 80;
    server_name books.example.com;
    return 308 https://books.example.com$request_uri;
}
server {
    listen 443 ssl;
    server_name books.example.com;
    ssl_certificate     /etc/nginx/tls/fullchain.pem;
    ssl_certificate_key /etc/nginx/tls/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    http2 on;
    location / {
        proxy_pass http://books;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

`308` 让客户端再发一次请求，并保留方法语义。`rewrite ... last` 则可以在内部改 URI 后重新选位置。两者会在浏览器地址栏和访问次数上表现不同。TLS 终止只覆盖浏览器到入口的这段通信。若上游也要求加密，应另行配置上游 HTTPS、服务器名称和证书验证。

### 4.11 两种更新要分开做

**重载 Nginx 配置。** 保存旧版，先 `-t`，再 `-s reload`。Master 尝试加载新配置并打开所需资源。成功后新 Worker 接手新连接，旧 Worker 让已在处理的请求收尾。无法应用新配置时，原有进程继续使用旧配置。重载信号已发送与新配置已生效是两个时点，需要复查日志和实际请求。

**滚动更新 Java 服务。** 先确认剩余实例能承载流量。计划更新 8081 时，在上游组对应行加 `down`，测试并重载。确认新请求流向 8082，等旧连接和在途任务完成，再更新 8081。直连验证应用就绪后把 8081 放回，观察一段时间，再处理 8082。若有长连接、共享数据库变更或定时任务，另行安排排空和兼容步骤。Nginx 只负责其中的流量切换。

实验结束后使用 `.\nginx.exe -c conf/guide.conf -s quit`。若练习环境已切换为系统管理的 Linux 服务，按第 7 章选择对应的管理方式。

本章参考 [代理](https://nginx.org/en/docs/http/ngx_http_proxy_module.html)、[上游组](https://nginx.org/en/docs/http/ngx_http_upstream_module.html)、[WebSocket](https://nginx.org/en/docs/http/websocket.html)、[请求速率](https://nginx.org/en/docs/http/ngx_http_limit_req_module.html)、[并发限制](https://nginx.org/en/docs/http/ngx_http_limit_conn_module.html)、[TLS](https://nginx.org/en/docs/http/ngx_http_ssl_module.html) 与 [进程控制](https://nginx.org/en/docs/control.html)。

<a id="s5"></a>
## 5. 总结操作在底层的对应

### 5.1 整个系统维护着什么？

**Nginx 维护着一套决定请求去向的规则，以及每条连接和每次请求当前处理到哪一步的记录。** 在需要访问其他服务时，它还维护候选上游及其可用情况。把入口想成前台，最重要的本领是能同时记住很多人各自等什么，在条件满足时接着办。

把前四章的内容按变化频率分开，就能看清这套结构。

| 哪些东西一起变化 | 维护的内容 | 什么时候变化 |
|---|---|---|
| 一代配置 | 监听地址、站点、路径规则、模块配置、上游组定义 | 启动或成功重载 |
| 一条连接 | 两端地址、套接字、读写事件、空闲状态 | 建连、就绪、等待、复用、关闭 |
| 一次请求 | URI、当前阶段、有效配置、选中的上游、缓冲进度、响应状态 | 从解析请求到记录日志，过程中可以多次暂停和继续 |
| 跨请求的信息 | 上游失败记录、空闲连接、缓存条目、速率计数 | 按各自策略复用、更新或过期，可能是 Worker 私有，也可能在共享内存中 |

这样看，改一个 `location` 改变的是以后如何选路。一次 `rewrite` 改变的是当前请求的 URI。一台后端临时失败改变的是调度时的候选状态。三件事的作用范围完全不同。

### 5.2 功能怎样由这些结构实现？

```text
事件就绪或超时 → 找回连接与请求进度 → 根据当前规则继续处理
                                         │
                       ┌─────────────────┼─────────────────┐
                       ▼                 ▼                 ▼
                 本地直接生成         复用缓存答案      选择一个上游
                       │                 │                 │
                       │                 │          等待、接收、必要时重试
                       └─────────────────┴─────────────────┘
                                         ▼
                            过滤与发送 → 完成并记录结果
                                         │
                          请求结束，连接可能继续等待下一次请求
```

| 最初需求 | 真正改变或利用了什么 | 能看到的结果 |
|---|---|---|
| 同时照顾很多慢连接 | 保存每条连接的进度，调度当前能推进的事件 | A 在等正文，B 仍能得到首页 |
| 动静分离 | 相同入口选中不同内容处理模块 | 封面从文件读取，书单才需要 Java |
| 反向代理 | 为同一请求分别管理下游与上游的通信 | 客户端地址不变，后端端口可以变 |
| 负载均衡 | 保留同一 URI，换一个合适的上游成员 | 同一业务可由 8081 或 8082 回答 |
| 保护慢上传或慢下载中的后端 | 调整两段通信间暂存数据的位置和时机 | 缓冲占用增加，上游可能更早释放 |
| 热点内容加速 | 在请求之间保留可共享的响应 | 命中时少一次业务查询 |
| 控制压力 | 按键累计速率或并发数，在进入内容阶段前做决定 | 可能延迟请求或提前返回 429 |
| 入口平滑重载 | 新旧 Worker 各自持有一代配置 | 新请求使用新规则，旧请求继续收尾 |
| 业务滚动更新 | 分批改变可接收新流量的成员 | 入口地址稳定，后端版本逐台变化 |

### 5.3 只用一个问题检验整个模型

**用户只点了一次“公共榜单”，上游到底会收到几次请求？** 假定没有后台刷新、额外子请求或客户端自动重试。

- **零次。** 入口已有可用缓存，或者在访问控制阶段就结束了请求。结合缓存标记与状态码才能分辨。
- **一次。** 缓存未命中，入口选一台服务取得结果。复用已有 TCP 连接也算一次新的 HTTP 请求。
- **发生两次上游尝试。** 首选成员失败，规则允许再选一台。若第一次连 TCP 都没建立，第一台应用实际收到零次。若应用已经处理请求而响应超时，就可能有两台应用都收到了请求。

现在可以从需求反推设计。想少建连接，就管理空闲连接。想少做重复查询，就判断哪些答案可以共享。想让长任务不挤在一起，就观察活动连接与实际耗时。想让用户尽早看到第一条事件，就排查从应用到浏览器沿途的缓冲。**先认清要减少的是哪一种等待或哪一种工作，再选配置。**

<a id="s6"></a>
## 6. 发展优化

### 6.1 先区分历史节点与学习顺序

第 1 章让图书项目从一台 Java 服务逐步长出各种能力，是便于学习的推演。下面选取能从[发行记录](https://nginx.org/en/CHANGES-1.30)和模块文档查到的真实节点。

| 时间或版本 | 能力变化 | 对旧教程的影响 |
|---|---|---|
| 2004 年，早期公开版本 | 面向高并发 Web 服务的事件驱动设计逐步投入实际使用 | 理解 C10K 先看连接和等待 |
| 1.3.13 | 支持经典 WebSocket 代理升级 | HTTP 请求可转入双向隧道 |
| 1.9.0、1.9.13 | 引入 stream，随后支持 UDP 监听 | 非 HTTP 流量也能交给相应模块 |
| 1.9.5、1.25.1 | 提供 HTTP/2 模块，后来增加独立的 `http2` 指令 | 新配置可用 `listen 443 ssl;` 配合 `http2 on;` |
| 1.25.0 | 出现实验性 HTTP/3 模块 | 需要相应构建、TLS 支持和 UDP 路径 |
| 1.29.4、1.29.7 | HTTP 代理模块支持向上游用 HTTP/2，随后默认代理版本改为 HTTP/1.1，上游连接复用默认开启 | 要区分面向浏览器与面向上游的协议，也要看安装版本 |

### 6.2 静态文件变大，怎样降低搬运开销？

**表示。** 一个待发缓冲可以描述文件的某个偏移范围，不必先把整份文件读进应用内存。

**结构。** 支持的平台上可通过 `sendfile` 请求内核把文件数据送到套接字，减少经用户态转手的开销。它关注数据如何搬运。Gzip 关注发送多少字节。代理缓存关注需不需要重新取得答案。

**用法。** 在适合的 Linux 静态文件位置试用 `sendfile on;`，固定文件大小与并发量，比较 CPU、吞吐和响应时间。TLS、压缩过滤、文件系统与平台能力都会影响实际路径。磁盘本身很慢时，还要评估文件读取是否拖住 Worker。

### 6.3 一条连接承载更多请求

| 协议 | 新的表示与组织 | 怎样使用和验证 |
|---|---|---|
| HTTP/1.1 | 同一连接可以先后处理多次请求 | 检查下游长连接时间与上游空闲复用 |
| HTTP/2 | 请求属于不同流，帧可以交错，共用一条 TCP 连接 | 在支持的 TLS 站点用 `http2 on;`，通过浏览器网络面板查看协议 |
| HTTP/3 | HTTP 流运行在基于 UDP 的 QUIC 上，流间独立交付能减少跨流的传输层队头阻塞 | 在支持的构建上同时安排 TCP HTTPS 与 UDP QUIC，向客户端声明可用协议 |

HTTP/2 使用同一条 TCP 字节流时，丢失的数据段可能让后续多个流都等着。QUIC 可以让没有缺失数据的其他流继续交付，但带宽和拥塞控制仍会互相影响。

以下是在已有 TLS 站点上增加 HTTP/3 的方向，保留原来的 `listen 443 ssl;`。本次 Win32 实验包不支持该模块。

```nginx
# Linux，已启用 HTTP/3 模块，放入现有 HTTPS server
listen 443 quic reuseport;
add_header Alt-Svc 'h3=":443"; ma=3600' always;
```

浏览器到 Nginx 即使协商了 HTTP/3，Nginx 到 Spring Boot 仍可用 HTTP/1.1。两段分别协商，判断时看清观察点。

### 6.4 只知道端口，还没有 HTTP 路径怎么办？

**表示与结构。** 四层代理处理 TCP 连接或 UDP 会话，七层 HTTP 代理能解析方法、主机名、URI、响应头等。若只需要把一条 TCP 连接转给指定服务，`stream` 就能表达。

```nginx
# 与 http 同级，需安装或加载 stream 模块
stream {
    upstream book_tcp {
        server 127.0.0.1:8081;
        server 127.0.0.1:8082;
    }
    server {
        listen 127.0.0.1:19090;
        proxy_pass book_tcp;
    }
}
```

这里即使流过 HTTP 字节，示例也按 TCP 连接选上游。一条连接里的后续请求仍会到同一个后端。若想按 `/api/` 与 `/images/` 分路，就需要能读懂 HTTP 路径的入口。

### 6.5 入口自己坏了怎么办？

两台 Java 解决了一部分后端可用性问题。单台 Nginx 所在的主机一旦不可用，后端再多也无济于事。可以在独立主机上运行多个入口，用前置负载均衡服务或适合环境的地址切换机制做健康判断和流量切换。

```text
                  前置入口与健康判断
                    /             \
               Nginx A           Nginx B
                    \             /
                  Java 业务实例组
```

**使用时多问一句。** 两台入口的缓存、速率计数和空闲连接通常各自维护。单台上的每秒 5 次限制，不能自然推导出整个集群每秒 5 次。还要安排证书、配置版本和日志的一致管理。

### 6.6 容器、微服务与 Kubernetes

**表示。** 多个独立容器通常有各自的网络命名空间。Nginx 容器中的 `127.0.0.1` 指向它自己。同一 Pod 内共享网络的容器是常见例外。把实验搬进容器时，要换成实际可达的服务名和端口。

**结构。** 在 Kubernetes 中，Service 表达一组服务端点。Ingress 或 Gateway API 资源表达入口路由意图，具体控制器负责把它落实到数据面。管理资源变化的是控制器，实际接收和转发请求的可以是 Nginx。

**用法。** 把书单的两条后端地址换成集群里的 `books` 服务，把站点名和 `/api/` 写成对应的路由规则。出现 404 时检查路由是否被目标控制器接受，出现上游不可达时再看 Service 的端口和就绪端点。Kubernetes 的 Ingress API 已冻结，新的路由能力主要通过 Gateway API 发展。选用前核对控制器的维护状态与支持范围。

### 6.7 开源版与商业版的边界

本指南的静态文件、反向代理、常见调度算法、被动失败处理和缓存都可以用具备对应模块的开源构建实现。NGINX Plus 另提供主动健康检查等能力。判断一个功能能否使用，先看已安装版本与 `nginx -V`，再查对应模块文档是否标明商业订阅。动态模块还要检查是否已加载。不要仅凭旧博客判断当前开源版是否具备某个功能。

进一步核对 [HTTP/2](https://nginx.org/en/docs/http/ngx_http_v2_module.html)、[HTTP/3](https://nginx.org/en/docs/http/ngx_http_v3_module.html)、[stream](https://nginx.org/en/docs/stream/ngx_stream_core_module.html)、[主动健康检查](https://nginx.org/en/docs/http/ngx_http_upstream_hc_module.html)、[Kubernetes Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) 与 [NGINX Gateway Fabric](https://docs.nginx.com/nginx-gateway-fabric/)。

<a id="s7"></a>
## 7. 指令接口

### 7.1 全面部分 · 命令行、模块与配置指令

**查表约定。** 下面按开源版 1.30.9 的功能分类，覆盖本文涉及的主要接口和常见扩展。表内给出常用上下文与典型语法，省略部分可选参数。默认值指模块内置行为，发行包附带的 `nginx.conf` 可以覆盖它。若需逐项核对所有模块，直接查 [官方指令总索引](https://nginx.org/en/docs/dirindex.html)、[变量总索引](https://nginx.org/en/docs/varindex.html) 和 [命令行手册](https://nginx.org/en/docs/switches.html)。

#### A. 程序入口与进程管理

| 调用 | 它对进程或文件做什么 |
|---|---|
| `nginx` | 按默认前缀和配置启动一个实例，已有服务时避免重复启动 |
| `nginx -h` 或 `nginx -?` | 查看本机程序支持的选项 |
| `nginx -v` / `nginx -V` | 查看版本 / 同时查看编译参数与相关库 |
| `nginx -p 前缀目录 -c 配置路径` | 确定运行前缀、主配置文件 |
| `nginx -e stderr` | 选择初始错误输出位置 |
| `nginx -g "daemon off;"` | 附加 main 层指令，常见于前台运行的容器 |
| `nginx -t` / `nginx -t -q` | 检查配置 / 安静检查，出错时仍提示 |
| `nginx -T` | 执行检查并输出本次从磁盘加载的配置和包含文件，不代表运行中所有 Worker 的实际配置 |
| `nginx -s reload` | 通知 Master 重新加载配置 |
| `nginx -s reopen` | 重新打开日志文件，可配合日志轮转 |
| `nginx -s quit` / `nginx -s stop` | 优雅退出 / 快速停止，后者可能中断请求 |

Windows 实验请保留 `.\nginx.exe` 和 `-c conf/guide.conf`。若启动时还用了 `-p`，后续检查和发信号时也使用一致的前缀。Linux 环境可参考 [官方安装说明](https://nginx.org/en/linux_packages.html)。例如采用 Ubuntu 自带软件源与 systemd 的全新实验机，可以按需使用以下命令。仓库提供的版本可能与本文不同。

```bash
sudo apt update
sudo apt install nginx
nginx -v
sudo nginx -t
sudo systemctl status nginx
# 尚未启动时
sudo systemctl start nginx
# 修改服务实际使用的配置后
sudo nginx -t && sudo systemctl reload nginx
```

#### B. 核心、事件、站点与文件

| 指令例子 | 常用位置 | 默认或未设时的行为 | 控制对象 |
|---|---|---|---|
| `worker_processes auto;` | main | 1 | Worker 数量，auto 尝试按可用 CPU 核心数确定 |
| `worker_connections 2048;` | events | 512 | 每个 Worker 的连接总量，包括上游 |
| `use epoll;` | events | 自动选择 | 事件通知方式，多数情况下保持自动 |
| `multi_accept on;` | events | off | 收到通知时是否尽量接受所有待接入连接，依平台而定 |
| `worker_rlimit_nofile 65535;` | main | 未单设 | Unix Worker 打开文件数限制，受系统约束 |
| `pid logs/guide.pid;` | main | 构建路径 | Master PID 文件 |
| `include mime.types;` | 可用于各配置层 | 不主动包含 | 把外部指令放在当前位置解析 |
| `load_module modules/…;` | main | 未加载额外模块 | 加载兼容的动态模块 |
| `listen 127.0.0.1:18080;` | server | 与权限和构建有关 | 本地监听地址与端口 |
| `server_name books.test;` | server | 空名称 | 在同一监听地址中选择站点 |
| `location = /healthz { … }` | server | 无自定义位置 | 选择一组位置配置 |
| `root html/guide;` | http、server、location | html | 加上完整 URI 查文件 |
| `alias /srv/covers/;` | location | 无 | 用目标路径替换位置匹配部分 |
| `index index.html;` | http、server、location | index.html | 目录首页，可能触发内部跳转 |
| `try_files $uri =404;` | server、location | 无 | 检查候选文件并选择回退结果 |
| `autoindex on;` | http、server、location | off | 在适用目录生成目录列表，留意公开范围 |
| `default_type application/octet-stream;` | http、server、location | text/plain | 无匹配 MIME 映射时的响应类型 |
| `sendfile on;` | http、server、location | off | 选择文件发送路径 |
| `client_max_body_size 20m;` | http、server、location | 1m | 限制请求体大小 |
| `client_body_buffer_size 16k;` | http、server、location | 通常 8k 或 16k | 读取请求体时使用的内存缓冲 |
| `keepalive_timeout 30s;` | http、server、location | 75s | 下游空闲连接保留时间 |
| `client_header_timeout 10s;` | http、server | 60s | 接收完整请求头的时间限制 |
| `client_body_timeout 30s;` | http、server、location | 60s | 读取请求体的间隔限制 |
| `send_timeout 30s;` | http、server、location | 60s | 向客户端写数据的间隔限制 |

#### C. 代理、上游与故障行为

下表中“三级”表示可写在 `http`、`server` 或 `location`。上游组内同名的长连接参数有独立含义。

| 指令例子 | 常用位置 | 默认或未设时的行为 | 底层效果 |
|---|---|---|---|
| `upstream books { … }` | http | 无 | 定义可选后端组 |
| `server 127.0.0.1:8081 weight=2;` | upstream | 权重 1 | 声明成员，默认按权重轮询 |
| `zone books_state 64k;` | upstream | 未设 | 让 Worker 共享组的运行信息 |
| `least_conn;` / `ip_hash;` / `hash $uri consistent;` | upstream | 未选择时轮询 | 改变取成员的算法，按需选其一 |
| `keepalive 8;` | upstream | 1.29.7 起 `32 local` | 每 Worker 缓存的上游空闲连接数量，`local` 限制跨位置复用 |
| `keepalive_timeout 30s;` | upstream | 60s | 上游空闲连接存活时间 |
| `proxy_pass http://books;` | location | 无 | 发起代理请求，注意目标 URI 的替换规则 |
| `proxy_http_version 1.1;` | 三级 | 1.29.7 起 1.1，之前 1.0 | 上游 HTTP 版本 |
| `proxy_set_header Host $host;` | 三级 | Host 通常取 `$proxy_host` | 改写发给上游的请求头，空值可去掉字段 |
| `proxy_connect_timeout 2s;` | 三级 | 60s | 建立上游连接的等待时间 |
| `proxy_send_timeout 30s;` | 三级 | 60s | 向上游连续两次写操作的间隔 |
| `proxy_read_timeout 15s;` | 三级 | 60s | 从上游连续两次读操作的间隔 |
| `proxy_request_buffering off;` | 三级 | on | 控制先接收全请求体还是尽早转发 |
| `proxy_buffering off;` | 三级 | on | 控制上游响应缓冲策略 |
| `proxy_buffer_size 8k;` | 三级 | 一页，通常 4k 或 8k | 读上游响应开头，通常含响应头 |
| `proxy_buffers 8 8k;` | 三级 | 8 个页大小的缓冲 | 单个代理响应的缓冲配置 |
| `proxy_next_upstream error timeout;` | 三级 | error timeout | 哪些问题允许考虑其他成员 |
| `proxy_next_upstream_tries 2;` | 三级 | 0，此项不额外限制 | 含首次在内的尝试数上限 |
| `proxy_intercept_errors on;` | 三级 | off | 允许符合条件的上游错误交由本地错误页处理 |
| `proxy_redirect default;` | 三级 | default | 按代理映射改写上游的 Location、Refresh 等响应头 |

#### D. 重写、缓存、压缩、TLS、限流与日志

| 指令或组合 | 常用位置 | 何时使用，默认行为 |
|---|---|---|
| `return 308 /new;` | server、location | 直接返回状态或重定向，默认无 |
| `rewrite ^/old/(.*)$ /new/$1 last;` | server、location | 内部替换后重选位置，`break` 则停止当前一组重写规则 |
| `map $host $site { … }` | http | 根据变量构造新变量，通常按需求值 |
| `error_page 404 /404.html;` | 三级 | 自定义错误页，注意内部跳转与响应码 |
| `proxy_cache_path … keys_zone=books:10m;` | http | 指定磁盘路径和共享索引，默认无 |
| `proxy_cache books;` | 三级 | 开启指定缓存，默认 off |
| `proxy_cache_key` / `proxy_cache_valid` | 三级 | 定义哪些请求等价、不同响应的缓存时长 |
| `proxy_cache_bypass` / `proxy_no_cache` | 三级 | 按条件跳过读缓存 / 跳过存缓存 |
| `proxy_cache_lock on;` | 三级 | 减少同一键的并发回源，默认 off |
| `gzip on;` / `gzip_types application/json;` | 三级 | 默认关闭压缩，启用后 HTML 默认纳入，其他类型另加 |
| `expires 1h;` | 三级 | 设置给客户端的缓存相关响应头，默认 off |
| `ssl_certificate` / `ssl_certificate_key` | http、server | 配置证书链与私钥，默认无文件 |
| `ssl_protocols TLSv1.2 TLSv1.3;` | http、server | 本文基线的默认 TLS 版本集合，依赖库支持 |
| `http2 on;` | http、server | 启用面向客户端的 HTTP/2，默认 off |
| `proxy_ssl_server_name on;` / `proxy_ssl_verify on;` | 三级 | 上游 HTTPS 的 SNI 与证书验证，默认均 off，验证时配置可信 CA |
| `limit_req_zone` / `limit_conn_zone` | http | 建立按键共享的统计区 |
| `limit_req` / `limit_conn` | 三级 | 使用已定义的区域限制速率或并发，默认无规则 |
| `limit_req_status` / `limit_conn_status` | 三级 | 拒绝时的状态码默认 503，可按接口约定改为 429 |
| `log_format route …;` | http | 定义日志字段与顺序 |
| `access_log logs/a.log route;` | 三级 | 记录完成的请求，常规默认格式为 combined |
| `error_log logs/e.log warn;` | main、三级等 | 记录指定级别及更严重的诊断，默认级别 error |
| `add_header X-Request-ID $request_id always;` | 三级 | 增加响应头，`always` 扩大适用状态码范围 |

**其他模块怎么找？** HTTP 服务查 `proxy_pass`，应用使用 FastCGI 时查 `fastcgi_pass`，gRPC 服务查 `grpc_pass`，TCP 或 UDP 服务查 `stream` 下的 `proxy_pass`。需要查看运行概况可了解 `stub_status`。先确定要处理的协议，再按[官方模块目录](https://nginx.org/en/docs/)选择接口。

### 7.2 常用部分 · 回来看这里

#### 日常动作速查

| 想做什么 | Windows 本章练习 | Linux 系统服务示例 |
|---|---|---|
| 检查配置 | `.\nginx.exe -t -c conf/guide.conf` | `sudo nginx -t` |
| 找磁盘上的实际配置 | `.\nginx.exe -T -c conf/guide.conf` | `sudo nginx -T` |
| 平滑加载 | `.\nginx.exe -c conf/guide.conf -s reload` | `sudo systemctl reload nginx` |
| 观察错误 | `Get-Content logs/guide-error.log -Tail 20 -Wait` | `sudo journalctl -u nginx -n 30` 并查看配置的 error_log |
| 结束练习 | `.\nginx.exe -c conf/guide.conf -s quit` | 服务由 systemd 管理时使用相应服务命令 |

#### 看变量还原请求

| 要查的问题 | 变量 |
|---|---|
| 谁发来、访问哪个站点 | `$remote_addr`、`$http_host`、`$host`、`$server_name`、`$server_port` |
| 原来请求什么、内部变成什么 | `$request`、`$request_uri`、`$uri`、`$args`、`$request_filename` |
| 最后返回什么、发送多少 | `$status`、`$body_bytes_sent`、`$sent_http_content_type` |
| 哪台后端答的、是否命中缓存 | `$upstream_addr`、`$upstream_status`、`$upstream_cache_status` |
| 时间花在哪里 | `$request_time`、`$upstream_connect_time`、`$upstream_header_time`、`$upstream_response_time` |
| 如何对应不同日志 | `$request_id`、`$connection`、`$connection_requests`、`$time_iso8601` |

#### 业务组合速查

| 需要 | 先确定的约定 | 可复用模板 |
|---|---|---|
| 前端网页与 Java 共用域名 | API 前缀、静态根目录 | 4.1 完整配置去掉模拟块，按 4.3 决定是否回退首页 |
| 删除或保留路径前缀 | Controller 真实路径 | 4.4 的四种 URI 替换结果 |
| 多实例调度 | 权重、可接受的重试语义 | 4.6 的 upstream 与 4.1 的代理位置 |
| 长连接与实时响应 | 协议升级或持续 HTTP 输出 | 4.7 的 WebSocket 或 SSE 配置 |
| 加速公共内容 | 什么人能共用同一响应 | 4.8 的缓存键、读写条件和压缩 |
| 约束流量、部署 HTTPS | 统计键、证书、域名 | 4.9 与 4.10 |
| 新版本替换旧版本 | 剩余容量、就绪判断、排空条件 | 4.11 与 8.4 |

<a id="s8"></a>
## 8. 规范使用与事故恢复

### 8.1 出问题时先确定请求最后走到了哪一步

```text
浏览器能连到目标入口吗？
  ├─ 不能 → 看进程、监听地址、端口、DNS、证书握手
  └─ 能   → 找到同一时间、站点、请求 ID 的入口记录
             ├─ 这次没有上游地址 → 查直接返回、文件路径、限流、缓存
             └─ 有上游地址       → 查每次尝试的地址、状态和时间
                                   ├─ 建连异常 → 查端口、实例与网络
                                   └─ 已有响应 → 对照上游日志、路径与业务处理
```

访问日志通常在请求结束时写入，也可能配置了日志缓冲、条件记录或关闭记录。找不到日志时，先核对实例、日志路径和请求是否结束。仅凭“没有一行记录”不能断言请求没来过。

### 8.2 同样的 404，怎么证明是哪一层返回的？

重新使用包含 MOCK 的第 4 章配置，访问两个不存在的地址。

```powershell
curl.exe -i 'http://127.0.0.1:18080/missing'
curl.exe -i 'http://127.0.0.1:18080/api/unknown'
Get-Content -LiteralPath logs/guide-access.log -Tail 2
```

这是本次实测的字段节选，为便于比较按上述顺序排列。

```text
GET /missing       uri=/missing       s=404  up=-               us=-
GET /api/unknown   uri=/api/unknown   s=404  up=127.0.0.1:8081  us=404
```

第一条没有调用上游，按这个配置去查 `html/guide/missing` 和 `try_files`。第二条有明确的上游 404，说明后端已经回答。直连上游时要复现它实际收到的路径，特别是 4.4 中的斜杠替换。若还有缓存、错误页拦截或内部跳转，需补看相关变量，不能把实验里的简化判断套给所有站点。

### 8.3 常见故障对照表

| 现象 | 优先确认 | 如何恢复或进一步判断 |
|---|---|---|
| `unknown directive` | 拼写、模块、当前版本 | 对照 `-V` 与模块文档，核实动态模块是否加载 |
| `directive is not allowed here` | 上下文和前一段括号 | 例如把 `map` 移回 http，重新做配置检查 |
| 端口绑定失败 | 端口是否已被占用、监听 IP 是否存在 | Windows 用 `Get-NetTCPConnection -LocalPort 18080 -State Listen` 查看归属，改测试端口或使用正确实例 |
| 改配置没效果 | 启动前缀、`-c`、包含文件、信号目标 | 确认磁盘配置与服务启动参数一致，读重载日志并用新请求检查 |
| 403 | 是本地权限、目录缺少首页，还是应用拒绝 | 先对照上游字段，再核对路径与运行用户的读取、目录穿越权限，按需修复 |
| 404 | 本地路径还是上游接口 | 复现 8.2，再推一遍 `root`、`alias`、`proxy_pass` |
| 413 | 请求体在哪一层被拒绝 | 同时检查入口和 Java 上传上限，计入 multipart 开销 |
| 429 | 入口或业务的限流情况 | 核实统计键、共享出口、阈值与日志，按观测结果调整 |
| 499 | Nginx 记录客户端在响应完成前断开 | 对齐客户端取消、前置代理超时、上游耗时，客户端通常看不到这个响应码 |
| 502 | 连接拒绝、上游过早断开、协议不匹配或响应异常 | 对照错误日志里的连接或读头阶段，确认 HTTP/HTTPS 和端口 |
| 503 | 本地限速、维护响应或上游过载 | 看 `us`、限流日志和上游状态，再决定恢复容量还是调整规则 |
| 504 | 等待上游建连或读数据超时 | 查上游耗时、线程池和数据库，确认实际瓶颈后再决定超时预算 |
| 接口返回 200 但解析 JSON 失败 | 响应头和正文是否为前端首页 | 把 API 与前端回退路径拆开，复查 location 匹配 |
| 分配不均 | 样本量、算法、活动连接、失败摘除和缓存 | 同时看次数、耗时、错误率。长连接一旦建立不会按每条消息再调度 |

**读耗时的例子。** 假设一次请求记录 `rt=2.400 ct=0.003 ht=1.900 ut=2.000`，单位都是秒。建连很快，接近 1.9 秒才收到完整上游响应头，先查应用从收到请求到开始响应这段。`ct`、`ht`、`ut` 的计时区间会重叠，不能相加。`rt−ut` 也不能直接等同于 Nginx 自己消耗的 CPU 时间。上传、下游发送与等待都可能贡献差值。若有多次上游尝试，应按出现顺序把多组地址、状态和耗时对应起来。

### 8.4 可重复的配置变更与回滚

1. **变更前**记录已验证版本、预计改动与期望结果。一次只改一个关键点，例如仅改变 `proxy_pass` 的目标 URI。对多文件配置，将关联的 `include` 和依赖一起纳入版本管理，私钥等敏感材料单独管理。
2. **检查时**使用和目标实例相同的程序、运行前缀及配置入口。`-t` 失败就先修复磁盘文件，保持旧进程继续运行。`-T` 的输出可能含敏感配置，分享前做必要删减。
3. **重载后**同时检查错误日志、首页、接口路径、真实应用就绪情况和错误率。语法正确只说明配置能被加载，无法保证路径符合接口约定。
4. **回滚时**恢复上一个已验证版本，再检查、重载、复测。若新规则已经让用户得到错误答案，先恢复服务，然后保留失败样本供复盘。

单文件实验可在同一 PowerShell 会话里这样操作。先备份已知正常的版本。

```powershell
$backup = "conf/guide.conf.$(Get-Date -Format yyyyMMdd-HHmmss).bak"
Copy-Item -LiteralPath conf/guide.conf -Destination $backup
```

编辑后按 4.4 检查并重载。仅在确实需要恢复本次备份时执行以下片段。

```powershell
Copy-Item -LiteralPath $backup -Destination conf/guide.conf
.\nginx.exe -t -c conf/guide.conf
if ($LASTEXITCODE -eq 0) {
    .\nginx.exe -c conf/guide.conf -s reload
}
Get-Content -LiteralPath logs/guide-error.log -Tail 12
curl.exe -i 'http://127.0.0.1:18080/api/books?page=2'
```

重载是异步交接，若第一条请求仍看见旧结果，结合日志确认新 Worker 已启动，再发一个新请求。

### 8.5 合上指南前，试着独立推导

**题目。** 书店新增 `/api/reports`，生成报表耗时 40 秒。前端希望每两秒看见进度。两台 Java 都能生成报表，发布时还要保证正在生成的报表不丢。你会先改哪几处？

**参考推导。** 先决定后端能否分段生成并及时刷新进度。如果 Java 在第 40 秒才一次性返回，入口没有早期数据可发。若采用 SSE，给该路径配置独立的响应缓冲和压缩策略，按最大静默间隔设置读取超时。再考虑用 `least_conn` 分散长任务，记录上游耗时。发布前停止把新任务交给待更新实例，观察已有任务完成。若要求断线后仍能继续，业务还要提供任务 ID、持久化状态和重新查询进度的能力。

答完这道题，回头看第 1 章的统一入口。你应该能区分哪些问题可以靠入口的路由、事件和缓冲解决，哪些必须由应用真正产生数据、保存状态并保证业务正确性。

**查阅入口**　[初学者指南](https://nginx.org/en/docs/beginners_guide.html) · [核心进程指令](https://nginx.org/en/docs/ngx_core_module.html) · [访问日志](https://nginx.org/en/docs/http/ngx_http_log_module.html) · [重写模块](https://nginx.org/en/docs/http/ngx_http_rewrite_module.html) · [响应头](https://nginx.org/en/docs/http/ngx_http_headers_module.html) · [Gzip](https://nginx.org/en/docs/http/ngx_http_gzip_module.html) · [官方源码](https://github.com/nginx/nginx/tree/release-1.30.9)
