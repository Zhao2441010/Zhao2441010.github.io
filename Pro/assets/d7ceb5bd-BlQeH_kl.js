import{D as e,E as s,H as n,K as r,O as i,S as a,T as o}from"/shared/assets/vue-3jyY25pa.js";import{t}from"./app-CBg14Ccd.js";var c=JSON.parse(`{"path":"/article/d7ceb5bd/","title":"并查集","lang":"zh-CN","frontmatter":{"title":"并查集","permalink":"/article/d7ceb5bd/","layout":"KnowledgeLayout","domain":"zhuxian","articleId":"d7ceb5bd","created":"2026-08-09T12:16:01.186Z","updated":"2026-12-16T11:23:08.859Z"},"readingTime":{"minutes":11.04,"words":3312},"git":{"createdTime":1798775623000,"updatedTime":1798775623000,"contributors":[{"name":"Zhao05","username":"Zhao05","email":"3159960251@qq.com","commits":1,"avatar":"https://avatars.githubusercontent.com/Zhao05?v=4","url":"https://github.com/Zhao05"}]},"filePathRelative":"generated/knowledge/zhuxian/d7ceb5bd.md","headers":[]}`),l=t({name:`d7ceb5bd.md`},[[`render`,function(t,c,l,u,d,f){let p=r(`ArticleImage`);return n(),o(`div`,null,[c[5]||=s(`<p><code>改自联合集训教案</code></p><hr><p>#用法: 并查集是维护<strong>同类</strong>或<strong>联通</strong>关系的数据结构</p><p>#两种优化 : <strong>路径压缩</strong>,<strong>按秩合并</strong><strong>路径压缩</strong>是<strong>忽略具体加入顺序,只保留关系</strong><strong>按秩合并</strong>是<strong>降低树的高度</strong></p><p>#其他并查集 :<strong>带权并查集</strong>,持久化并查集,可撤销并查集</p><p>#题单 :https://www.luogu.com.cn/training/1069843#problems</p><hr><h4 id="举例" tabindex="-1"><a class="header-anchor" href="#举例"><span>举例:</span></a></h4><p>. 已知a和b同班,b和d同班......如何快速求出x和y<strong>是不是同班同学</strong> . 图上某些点在不在一个<strong>联通块</strong>也就是能不能到达</p><hr><h2 id="普通并查集o-1-n-便于理解-实际不用-速度很慢" tabindex="-1"><a class="header-anchor" href="#普通并查集o-1-n-便于理解-实际不用-速度很慢"><span>普通并查集O(1~n): 便于理解,实际不用,速度很慢</span></a></h2>`,11),a(`p`,null,[c[0]||=e(`用`,-1),c[1]||=a(`strong`,null,`最上层(根节点)的标号表示集合`,-1),c[2]||=e(` 所有元素都可以找到根节点`,-1),i(p,{src:`/shared/images/7fd32104f1bc418fca326a72.webp`,alt:``,width:`1280`,height:`405`})]),c[6]||=a(`h2`,{id:`每次合并-把x的根节点fx添加到y的根节点fy`,tabindex:`-1`},[a(`a`,{class:`header-anchor`,href:`#每次合并-把x的根节点fx添加到y的根节点fy`},[a(`span`,null,[e(`每次合并,把x的`),a(`strong`,null,`根节点fx`),e(`添加到y的`),a(`strong`,null,`根节点fy`)])])],-1),i(p,{src:`/shared/images/cc091c3eb82327da90635c1b.jpg`,alt:``,width:`1920`,height:`801`}),c[7]||=s(`<div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>const int N= +9;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int f[N];//f[i]是i的上一级节点,f[i]==i说明该节点是根节点</span></span>
<span class="line"><span>int sz[N];//sz[i]记录集合i有多少元素</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void init(){</span></span>
<span class="line"><span>	for(int i=0;i&lt;N;i++){</span></span>
<span class="line"><span>		f[i]=i;//i自己就是一个集合</span></span>
<span class="line"><span>		sz[i]=1;//元素一个</span></span>
<span class="line"><span>	}</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int fin(int x){</span></span>
<span class="line"><span>	if(x==f[x]){</span></span>
<span class="line"><span>	//找到根节点 -&gt;根节点i的下标就代表这个集合</span></span>
<span class="line"><span>	//一个集合中所有的元素最终都能找到根节点i</span></span>
<span class="line"><span>		return x;</span></span>
<span class="line"><span>	}</span></span>
<span class="line"><span>	return fin(f[x]);</span></span>
<span class="line"><span>	//没有路径压缩,逐层向上找</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void uni(int x,int y){</span></span>
<span class="line"><span>	int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span>	//先找他们分别属于哪个集合</span></span>
<span class="line"><span>	if(fx==fy)return ;</span></span>
<span class="line"><span>	//属于同一个,避免重复合并</span></span>
<span class="line"><span>	f[fx]=fy;</span></span>
<span class="line"><span>	//把x的根节点加到y的根节点上</span></span>
<span class="line"><span>	//注意,我们在加入时不考虑具体是通过谁加入,而是直接加在根节点</span></span>
<span class="line"><span>	</span></span>
<span class="line"><span>	sz[fy]+=sz[fx];</span></span>
<span class="line"><span>	//把fx的元素数量加到fy上</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div><h2 id="路径压缩o-1-查找后将路径节点都添加到根节点上" tabindex="-1"><a class="header-anchor" href="#路径压缩o-1-查找后将路径节点都添加到根节点上"><span>路径压缩O(1):查找后将路径节点都添加到根节点上</span></a></h2>`,2),i(p,{src:`/shared/images/d76042c073c1cbb7fd6ce777.jpg`,alt:``,width:`1280`,height:`405`}),c[8]||=s(`<p>只需要fin的修改一行</p><div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>int fin(int x){</span></span>
<span class="line"><span>\xA0 \xA0 if(x==f[x]){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 return x;</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 return f[x]=fin(f[x]);</span></span>
<span class="line"><span>\xA0 \xA0 //路径压缩,将路径上的点加到根节点上</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div><h2 id="按秩合并o-α-将低树加到-高树的根节点-上" tabindex="-1"><a class="header-anchor" href="#按秩合并o-α-将低树加到-高树的根节点-上"><span>按秩合并O(α):将低树加到&quot;高树的根节点&quot;上</span></a></h2>`,3),i(p,{src:`/shared/images/cc091c3eb82327da90635c1b.jpg`,alt:``,width:`1920`,height:`801`}),c[9]||=s(`<p>新增ran数组记录rank-&gt;最高的树高</p><div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>int f[N];</span></span>
<span class="line"><span>int sz[N];</span></span>
<span class="line"><span>int ran[N];</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void init(){</span></span>
<span class="line"><span>\xA0 \xA0 for(int i=0;i&lt;N;i++){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 f[i]=i;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 sz[i]=1;\xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 ran[i]=0;</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span></span></span>
<span class="line"><span>void uni(int x,int y){</span></span>
<span class="line"><span>\xA0 \xA0 int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span>\xA0 \xA0 if(fx==fy)return ;</span></span>
<span class="line"><span>\xA0 \xA0 if(ran[fx]==ran[fy]){</span></span>
<span class="line"><span>\xA0 \xA0 //只有秩相等才加1</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 f[fx]=fy;//把fx加到fy上</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 sz[fy]+=sz[fx];</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 ran[fy]++;//被加的秩+1</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 else if(ran[fx]&gt;ran[fy]){</span></span>
<span class="line"><span>\xA0 \xA0 //把低秩的加到高秩上面</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 f[fy]=fx;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 sz[fx]+=sz[fy];</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 f[fx]=fy;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 sz[fy]+=sz[fx];</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div><p>ps: <strong>一般情况下,只使用路径压缩即可 使用按秩合并一般不能使用路径压缩(路径压缩破坏了按秩合并的信息)</strong></p><h2 id="带权并查集" tabindex="-1"><a class="header-anchor" href="#带权并查集"><span>带权并查集</span></a></h2><p>我们维护的并查集既有同类关系,也有<strong>权值信息</strong> 1.信息<strong>可以传递到根节点</strong>,那么可以用<strong>路径合并或按秩压缩</strong><strong>不能传递</strong>,那么<strong>只能用按秩压缩</strong> #传递的意思是当前节点相对于父节点的信息可以通过路径转化为相对根节点的信息</p><p>2.要在<strong>查找(fin),初始化(init)和合并(uni)时正确维护权值信息</strong><strong>初始化</strong>的维护是要<strong>节点存储信息是自己的信息</strong><strong>查找</strong>的维护是在<strong>路径压缩时将信息维护成为相对根节点信息</strong>或者取得值 <strong>合并</strong>的维护是在<strong>合并x,y时由x,y的信息正确合并根节点fx,fy的信息</strong></p>`,6),a(`p`,null,[c[3]||=e(`https://www.luogu.com.cn/problem/P2024 `,-1),i(p,{src:`/shared/images/15c2e8fca80dcf3fa040f4f1.webp`,alt:``,width:`774`,height:`701`})]),c[10]||=s(`<div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>环形 \xA0 a-&gt;b-&gt;c-&gt;a</span></span>
<span class="line"><span>\xA0 \xA0 用一种动物去表示其他的动物</span></span>
<span class="line"><span>\xA0 \xA0 同类距离0 食物距离1,天敌距离2</span></span>
<span class="line"><span>那么 </span></span>
<span class="line"><span>	用dis[x]存x与父节点关系</span></span>
<span class="line"><span>	0同类,1 x是父节点食物,2 x吃父</span></span>
<span class="line"><span>	</span></span>
<span class="line"><span>	关系传递是(dis[a]+dis[b])mod3</span></span>
<span class="line"><span>	</span></span>
<span class="line"><span>在init中正确让节点指向自己</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void init(){</span></span>
<span class="line"><span>	for(int i=1;i&lt;N;i++){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 f[i]=i;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 dis[i]=0;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //自己和自己同类</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span>	</span></span>
<span class="line"><span>在fin中维护路径压缩:</span></span>
<span class="line"><span>int fin(int x){</span></span>
<span class="line"><span>\xA0 \xA0 if(x==f[x]){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 return x;</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 int fx=fin(f[x]);</span></span>
<span class="line"><span>	//将父节点压到根节点上</span></span>
<span class="line"><span>\xA0 \xA0 dis[x]=(dis[x]+dis[f[x]])%3;</span></span>
<span class="line"><span>	//由自己相对于父节点,父节点相对于根节点的信息</span></span>
<span class="line"><span>	//将自己的信息更新为相对根节点的信息</span></span>
<span class="line"><span>\xA0 \xA0 return f[x]=fx;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>在uni中由x,y的信息正确合并fx,fy</span></span>
<span class="line"><span>void uni(int x,int y,int val){</span></span>
<span class="line"><span>//x到y的关系是val</span></span>
<span class="line"><span>\xA0 \xA0 int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span>\xA0 \xA0 if(fx==fy)return ;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 //x-&gt;fx的关系是dis[x]</span></span>
<span class="line"><span>\xA0 \xA0 //y-&gt;fy的关系是dis[y]</span></span>
<span class="line"><span>\xA0 \xA0 //x-&gt;y的关系是val</span></span>
<span class="line"><span>\xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 //把fx加到fy上 fx-&gt;fy</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 //x-&gt;fy是dis[x]+dis[fx]</span></span>
<span class="line"><span>\xA0 \xA0 //       x-&gt;fx  fx-&gt;fy</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 // \xA0 也是val+dis[y]</span></span>
<span class="line"><span>	//      x-&gt;y y-&gt;fy</span></span>
<span class="line"><span>	</span></span>
<span class="line"><span>\xA0 \xA0 f[fx]=fy;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 dis[fx]=((val+dis[y]-dis[x])%3+3)%3;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span></span></span>
<span class="line"><span></span></span>
<span class="line"><span>void solve(){</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 int n,q;</span></span>
<span class="line"><span>\xA0 \xA0 cin&gt;&gt;n&gt;&gt;q;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 for(int i=1;i&lt;=n;i++){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 f[i]=i;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 dis[i]=0;</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 int num=0;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 while(q--){</span></span>
<span class="line"><span>\xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 int md,x,y;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 cin&gt;&gt;md&gt;&gt;x&gt;&gt;y;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 if(x&gt;n||y&gt;n||x&lt;0||y&lt;0){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 num++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 continue;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 if(md==1){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(fx==fy){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //已经在一个集合</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(dis[x]==dis[y]){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // cout&lt;&lt;&quot;YES&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // cout&lt;&lt;&quot;NO&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 num++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // cout&lt;&lt;&quot;YES&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 uni(x,y,0);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(fx==fy){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //已经在一个集合</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //x-&gt;root dis[x]</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //y-&gt;root dis[y]</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //x-&gt;root=x-&gt;y-&gt;root</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 int disxy=((dis[x]-dis[y])%3+3)%3;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(disxy==2){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // cout&lt;&lt;&quot;YES&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // cout&lt;&lt;&quot;NO&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 num++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // cout&lt;&lt;&quot;YES&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 uni(x,y,2);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //x吃y,x到y距离2</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 cout&lt;&lt;num&lt;&lt;endl;</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div>`,1),a(`p`,null,[c[4]||=e(`https://acm.hdu.edu.cn/contest/problem?cid=1235&pid=1011 `,-1),i(p,{src:`/shared/images/b07d58a5f9cd750cacfef696.webp`,alt:``,width:`1034`,height:`846`})]),c[11]||=s(`<div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>//我们有若干组xi+xj=2c按照顺序给出</span></span>
<span class="line"><span>//根据已有的条件去判断</span></span>
<span class="line"><span>//对于正确的,我们加入已有条件</span></span>
<span class="line"><span>//对于错误的,我们不进行额外处理</span></span>
<span class="line"><span></span></span>
<span class="line"><span>//根据一组xi+xj=val1,我们可以写出xj=val1-k1*xi k1=1的表达式</span></span>
<span class="line"><span>//用xi去表示xj</span></span>
<span class="line"><span>//  下一组xj+xk=val2,那么xk=val2-k2*xj k2=1</span></span>
<span class="line"><span>//  带入xj=val1-1*xi,那么xk=val2-k2*(val1-k1*xi)</span></span>
<span class="line"><span>//                      xk=(val2-val1)- (-1*k1*k2) xi</span></span>
<span class="line"><span></span></span>
<span class="line"><span>//那么,我们可以选择一个点作为根节点来表示其他的x</span></span>
<span class="line"><span>//他们之间的信息可以通过xk=(val2-val1)- (-1*k1*k2) xi来传递</span></span>
<span class="line"><span></span></span>
<span class="line"><span>//不妨设计并查集状态为 x[i]=vali-ki*x[f[i]]</span></span>
<span class="line"><span>struct node{</span></span>
<span class="line"><span>\xA0 \xA0 int fa;</span></span>
<span class="line"><span>\xA0 \xA0 int val;</span></span>
<span class="line"><span>\xA0 \xA0 int k;</span></span>
<span class="line"><span>//a[i]=val-k*a[fa]</span></span>
<span class="line"><span>}a[N];</span></span>
<span class="line"><span></span></span>
<span class="line"><span>对于init的维护</span></span>
<span class="line"><span>void init(int n){</span></span>
<span class="line"><span>\xA0 \xA0 for(int i=1;i&lt;=n;i++){</span></span>
<span class="line"><span>\xA0 \xA0 //a[i]=0- -1*a[i]</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[i].fa=i;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[i].val=0;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[i].k=-1;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //本题额外维护的信息</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //分别表示是否有值与数值</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 hav[i]=0;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 ans[i]=INF;</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>对于fin的维护  路径压缩的维护</span></span>
<span class="line"><span>int fin(int x){</span></span>
<span class="line"><span>\xA0 \xA0 if(a[x].fa==x){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 return x;</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 int rt=fin(a[x].fa);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //先把自己的父节点压到根上</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //通过xk=(val2-val1)- (-1*k1*k2) xi来更新val,k</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[x].val=a[x].val-a[x].k*a[a[x].fa].val;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[x].k=-1*a[x].k*a[a[x].fa].k;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[x].fa=rt;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 return rt;</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>对uni的维护</span></span>
<span class="line"><span>这里是根据x和y去合并fx和fy</span></span>
<span class="line"><span>需要正确处理fx和fy的关系</span></span>
<span class="line"><span>void uni(int x,int y,int val){</span></span>
<span class="line"><span>//把y合并到x上</span></span>
<span class="line"><span>\xA0 \xA0 int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span>\xA0 \xA0 if(fx==fy)return ;</span></span>
<span class="line"><span>\xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 //ax+ay=val</span></span>
<span class="line"><span>\xA0 \xA0 //ax=vx-kx arx</span></span>
<span class="line"><span>\xA0 \xA0 //ay=vy-ky ary</span></span>
<span class="line"><span>\xA0 \xA0 //根据这三个表达式去求arx和ary的关系式</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 //输入x与y,实际合并fx与fy</span></span>
<span class="line"><span>\xA0 \xA0 //用fx表示fy</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 a[fy].val=(a[x].val+a[y].val-val)/a[y].k;</span></span>
<span class="line"><span>\xA0 \xA0 a[fy].k=a[x].k/a[y].k;</span></span>
<span class="line"><span>\xA0 \xA0 a[fy].fa=fx;</span></span>
<span class="line"><span>  </span></span>
<span class="line"><span>\xA0 \xA0 hav[fy]=0;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>本题对于赋值和求值</span></span>
<span class="line"><span>只需要持续维护根节点的值即可</span></span>
<span class="line"><span>其他节点可以根据算式计算</span></span>
<span class="line"><span>void up(int x,int val){</span></span>
<span class="line"><span>//a[x]=val,根据关系式更新根节点的值</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 int fx=fin(x);</span></span>
<span class="line"><span>\xA0 \xA0 hav[fx]=1;</span></span>
<span class="line"><span>\xA0 \xA0 ans[fx]=(a[x].val-val)/a[x].k;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span>int getval(int x){</span></span>
<span class="line"><span>//根据根节点的值求a[x]的值</span></span>
<span class="line"><span>\xA0 \xA0 int fx=fin(x);</span></span>
<span class="line"><span>\xA0 \xA0 if(!hav[fx])return INF;</span></span>
<span class="line"><span>\xA0 \xA0 return a[x].val-a[x].k*ans[fx];</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>对于求值的情况</span></span>
<span class="line"><span>1.ax+ax=val</span></span>
<span class="line"><span>2.ax和ay已经在一个并查集</span></span>
<span class="line"><span>	如果属于同一个集合</span></span>
<span class="line"><span>	那么,可以表述为矩阵</span></span>
<span class="line"><span>	x \xA0 y \xA0 root \xA0 val</span></span>
<span class="line"><span>	1 \xA0 \xA0 \xA0 \xA0kx \xA0 \xA0vx</span></span>
<span class="line"><span>		1 \xA0 \xA0ky \xA0 \xA0vy</span></span>
<span class="line"><span>	1 \xA0 1 \xA0 \xA0 \xA0 \xA0 \xA0val</span></span>
<span class="line"><span>如果kx+ky==0,两秩,判断无解或者不成立</span></span>
<span class="line"><span>否则,三秩矩阵,可以计算</span></span>
<span class="line"><span></span></span>
<span class="line"><span>code:</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void solve(){</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 int n,m;</span></span>
<span class="line"><span>\xA0 \xA0 cin&gt;&gt;n&gt;&gt;m;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 for(int i=1;i&lt;=n;i++){</span></span>
<span class="line"><span>\xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[i].fa=i;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[i].val=0;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 a[i].k=-1;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //a[i]= 0 - -1*a[i]</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 ans[i]=INF;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 hav[i]=0;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 int k=0;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 for(int i=1;i&lt;=m;i++){</span></span>
<span class="line"><span>\xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 int x,y,val;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 cin&gt;&gt;x&gt;&gt;y&gt;&gt;val;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 x=(x+k-1)%n +1;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 y=(y+k-1)%n +1;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 val=(val+k)%moc +1;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //题目中要求对x,y,val特殊处理</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 if(x==y){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //赋值或者判断正误</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 int xval=getval(x);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(xval==INF){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Yes&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 k++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 up(x,val);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(xval==val){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Yes&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 k++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;No&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 continue;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 </span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 if(fx==fy){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //在相同的集合,求值或者判断正误</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(hav[fx]){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 int xv=getval(x);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 int yv=getval(y);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(xv+yv==val*2){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Yes&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 k++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;No&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //现在三秩矩阵</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // \xA0x \xA0 \xA0y \xA0 \xA0root \xA0 \xA0val</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // \xA01 \xA0 \xA0 \xA0 \xA0 kx \xA0 \xA0 \xA0vx</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // \xA0 \xA0 \xA0 1 \xA0 \xA0ky \xA0 \xA0 \xA0vy</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 // \xA01 \xA0 \xA01 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0val</span></span>
<span class="line"><span></span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(a[x].k+a[y].k==0){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(a[x].val+a[y].val==val*2){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Yes&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 k++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;No&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Yes&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 k++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 up(fx,(a[x].val+a[y].val-val*2)/(a[x].k+a[y].k));</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 } \xA0</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 //在不同的集合</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(hav[fx]&amp;&amp;hav[fy]){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //都有值,值相等满足原有就合并</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(getval(x)+getval(y)==val*2){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Yes&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 k++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 uni(x,y,val*2);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;No&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 //没有取值的约束,可以合并</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Yes&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 k++;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(hav[fx]){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 uni(x,y,val*2);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else if(hav[fy]){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 uni(y,x,val*2);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 uni(x,y,val*2);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>// for(int i=1;i&lt;=n;i++){</span></span>
<span class="line"><span>// \xA0 \xA0 cout&lt;&lt;i&lt;&lt;&quot; &quot;&lt;&lt;a[i].val&lt;&lt;&quot; &quot;&lt;&lt;a[i].k&lt;&lt;&quot; &quot;&lt;&lt;a[i].fa&lt;&lt;endl;</span></span>
<span class="line"><span>// \xA0 \xA0 cout&lt;&lt;getval(i)&lt;&lt;endl;</span></span>
<span class="line"><span>// }</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div><h2 id="题目" tabindex="-1"><a class="header-anchor" href="#题目"><span>题目</span></a></h2><p>#基础题四道 https://www.luogu.com.cn/problem/P3367</p><div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>模板题</span></span>
<span class="line"><span></span></span>
<span class="line"><span>普通并查集会超时,50分</span></span>
<span class="line"><span>加上路径压缩或按秩合并均可AC</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void solve(){</span></span>
<span class="line"><span>	int n,m;</span></span>
<span class="line"><span>\xA0 \xA0 cin&gt;&gt;n&gt;&gt;m;</span></span>
<span class="line"><span>\xA0 \xA0 init();</span></span>
<span class="line"><span>\xA0 \xA0 while(m--){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 int md,x,y;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 cin&gt;&gt;md&gt;&gt;x&gt;&gt;y;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 if(md==1){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 uni(x,y);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 if(fx==fy){</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0 cout&lt;&lt;&quot;Y&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }else{</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 \xA0   cout&lt;&lt;&quot;N&quot;&lt;&lt;endl;</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 \xA0 \xA0 }</span></span>
<span class="line"><span>\xA0 \xA0 }</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div><p>https://www.luogu.com.cn/problem/P3366</p><div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>生成树 判断点是否已经加入</span></span>
<span class="line"><span></span></span>
<span class="line"><span>struct edge{</span></span>
<span class="line"><span>    int l,r,val;</span></span>
<span class="line"><span>}e[N];</span></span>
<span class="line"><span>bool cmp(edge&amp;a,edge&amp;b){</span></span>
<span class="line"><span>    return a.val&lt;b.val;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int bc[N];</span></span>
<span class="line"><span>int find(int x){</span></span>
<span class="line"><span>    if(x==bc[x])return x;</span></span>
<span class="line"><span>    return bc[x]=find(bc[x]);</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int n,m;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>signed main(){</span></span>
<span class="line"><span>    cin&gt;&gt;n&gt;&gt;m;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    for(int i=1;i&lt;=n;i++){</span></span>
<span class="line"><span>        bc[i]=i;</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    for(int i=1;i&lt;=m;i++){</span></span>
<span class="line"><span>        cin&gt;&gt;e[i].l&gt;&gt;e[i].r&gt;&gt;e[i].val;</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    sort(e+1,e+1+m,cmp);</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    int num=0;</span></span>
<span class="line"><span>    int ans=0;</span></span>
<span class="line"><span>    for(int i=1;i&lt;=m;i++){</span></span>
<span class="line"><span>        int ll=find(e[i].l);</span></span>
<span class="line"><span>        int rr=find(e[i].r);</span></span>
<span class="line"><span></span></span>
<span class="line"><span>        if(ll==rr)continue;</span></span>
<span class="line"><span>        bc[ll]=rr;</span></span>
<span class="line"><span>        //很简单的判断</span></span>
<span class="line"><span>        </span></span>
<span class="line"><span>        ans=ans+e[i].val;</span></span>
<span class="line"><span>        num++;</span></span>
<span class="line"><span>        if(num==n-1)break;</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span>    if(num==n-1)cout&lt;&lt;ans&lt;&lt;endl;</span></span>
<span class="line"><span>    else cout&lt;&lt;&quot;orz&quot;&lt;&lt;endl;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div><p>https://www.luogu.com.cn/problem/P1621</p><div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>加上一些条件判断的简单并查集使用</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int bc[N];</span></span>
<span class="line"><span></span></span>
<span class="line"><span></span></span>
<span class="line"><span>bool is[N];</span></span>
<span class="line"><span>vector&lt;int&gt;prime;</span></span>
<span class="line"><span>vector&lt;int&gt;pr;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int l,r,p;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void pre(){</span></span>
<span class="line"><span>//欧拉筛求所有素数</span></span>
<span class="line"><span>    for(int i=2;i&lt;N;i++){</span></span>
<span class="line"><span>        if(!is[i]){</span></span>
<span class="line"><span>            prime.push_back(i);</span></span>
<span class="line"><span>            if(i&gt;=p)pr.push_back(i);</span></span>
<span class="line"><span>            //pr记录大于p的素数</span></span>
<span class="line"><span>        }</span></span>
<span class="line"><span>        for(int j=0;j&lt;prime.size()&amp;&amp;prime[j]*i&lt;N;j++){</span></span>
<span class="line"><span>            is[prime[j]*i]=1;</span></span>
<span class="line"><span>            if(i%prime[j]==0)break;</span></span>
<span class="line"><span>        }</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int find(int x){</span></span>
<span class="line"><span>    if(bc[x]==x)return x;</span></span>
<span class="line"><span>    else return bc[x]=find(bc[x]);</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>signed main(){</span></span>
<span class="line"><span>ios::sync_with_stdio(0),cin.tie(0),cout.tie(0);</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    cin&gt;&gt;l&gt;&gt;r&gt;&gt;p;</span></span>
<span class="line"><span>    </span></span>
<span class="line"><span>    pre();</span></span>
<span class="line"><span>    </span></span>
<span class="line"><span>    for(int i=1;i&lt;=1e5;i++){</span></span>
<span class="line"><span>        bc[i]=i;</span></span>
<span class="line"><span>        //初始化</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>	//埃氏筛时间复杂度O(lognlogn)</span></span>
<span class="line"><span>    for(auto t:pr){</span></span>
<span class="line"><span>        int fs=0;</span></span>
<span class="line"><span>        for(int i=t;i&lt;=r;i+=t){</span></span>
<span class="line"><span>            if(i&lt;l)continue;</span></span>
<span class="line"><span>            if(!fs)fs=i;</span></span>
<span class="line"><span>            if(find(i)!=find(fs)){</span></span>
<span class="line"><span>                bc[find(i)]=find(fs);</span></span>
<span class="line"><span>            }</span></span>
<span class="line"><span>        }</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span>    int ans=0;</span></span>
<span class="line"><span>    for(int i=l;i&lt;=r;i++){</span></span>
<span class="line"><span>        if(i==bc[i])ans++;</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    cout&lt;&lt;ans&lt;&lt;endl;</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div><p>https://www.luogu.com.cn/problem/P3820</p><div class="language- line-numbers-mode" data-highlighter="shiki" data-ext="" style="--shiki-light:#393a34;--shiki-dark:#dbd7caee;--shiki-light-bg:#ffffff;--shiki-dark-bg:#121212;"><pre class="shiki shiki-themes vitesse-light vitesse-dark vp-code"><code class="language-"><span class="line"><span>并查集记录数量+不能随意改变现有并查集节点</span></span>
<span class="line"><span></span></span>
<span class="line"><span>const int N=2e6 +9;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int f[N],sz[N];</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int fin(int x){</span></span>
<span class="line"><span>    if(x==f[x])return x;</span></span>
<span class="line"><span>    return f[x]=fin(f[x]);</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void uni(int x,int y){</span></span>
<span class="line"><span>    int fx=fin(x),fy=fin(y);</span></span>
<span class="line"><span>    if(fx==fy)return ;</span></span>
<span class="line"><span>    f[fx]=fy;</span></span>
<span class="line"><span>    sz[fy]+=sz[fx];</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void spl(int x){</span></span>
<span class="line"><span>//不会破坏联通,所以可以直接减</span></span>
<span class="line"><span>    int fx=fin(x);</span></span>
<span class="line"><span>    sz[fx]--;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span></span></span>
<span class="line"><span>int n,m;</span></span>
<span class="line"><span>int las;</span></span>
<span class="line"><span>int mp[N];</span></span>
<span class="line"><span>int dx[4]={0,0,1,-1};</span></span>
<span class="line"><span>int dy[4]={1,-1,0,0};</span></span>
<span class="line"><span></span></span>
<span class="line"><span>int getind(int x,int y){</span></span>
<span class="line"><span>//二维映射到一维</span></span>
<span class="line"><span>    return (x-1)*m+y;</span></span>
<span class="line"><span>}</span></span>
<span class="line"><span></span></span>
<span class="line"><span>void solve(){</span></span>
<span class="line"><span></span></span>
<span class="line"><span></span></span>
<span class="line"><span>    cin&gt;&gt;n&gt;&gt;m;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    for(int i=1;i&lt;=n;i++){</span></span>
<span class="line"><span>        for(int j=1;j&lt;=m;j++){</span></span>
<span class="line"><span>            int ind=getind(i,j);</span></span>
<span class="line"><span>            char c;</span></span>
<span class="line"><span>            cin&gt;&gt;c;</span></span>
<span class="line"><span>            if(c==&#39;.&#39;)mp[ind]=ind;</span></span>
<span class="line"><span>            //mp记录这个位置对应的并查集标号</span></span>
<span class="line"><span>            //后面使用新增避免破坏原树形结构</span></span>
<span class="line"><span>            else mp[ind]=0;</span></span>
<span class="line"><span></span></span>
<span class="line"><span>            sz[ind]=1;</span></span>
<span class="line"><span>            f[ind]=ind;</span></span>
<span class="line"><span>            las=ind+1;</span></span>
<span class="line"><span>        }</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    for(int i=1;i&lt;=n;i++){</span></span>
<span class="line"><span>        for(int j=1;j&lt;=m;j++){</span></span>
<span class="line"><span>            int ind=getind(i,j);</span></span>
<span class="line"><span>            if(mp[ind]){</span></span>
<span class="line"><span>                for(int k=0;k&lt;4;k++){</span></span>
<span class="line"><span>                    int x=i+dx[k];</span></span>
<span class="line"><span>                    int y=j+dy[k];</span></span>
<span class="line"><span>                    if(x&gt;0&amp;&amp;x&lt;=n&amp;&amp;y&gt;0&amp;&amp;y&lt;=m&amp;&amp;mp[getind(x,y)]){</span></span>
<span class="line"><span>		                uni(ind,getind(x,y));                     </span></span>
<span class="line"><span>		                //合并现有温泉</span></span>
<span class="line"><span>                    }</span></span>
<span class="line"><span>                }</span></span>
<span class="line"><span>            }</span></span>
<span class="line"><span>        }</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span></span></span>
<span class="line"><span>    int q;</span></span>
<span class="line"><span>    cin&gt;&gt;q;</span></span>
<span class="line"><span>    while(q--){</span></span>
<span class="line"><span>        int md,cs;</span></span>
<span class="line"><span>        cin&gt;&gt;md&gt;&gt;cs;</span></span>
<span class="line"><span>        if(md==1){</span></span>
<span class="line"><span>            int ans=0,ansi=1;</span></span>
<span class="line"><span>            for(int i=1;i&lt;=cs;i++){</span></span>
<span class="line"><span>                int a,b;</span></span>
<span class="line"><span>                cin&gt;&gt;a&gt;&gt;b;</span></span>
<span class="line"><span>                int ind=getind(a,b);</span></span>
<span class="line"><span>                if(mp[ind]&gt;0&amp;&amp;sz[fin(mp[ind])]&gt;ans){</span></span>
<span class="line"><span>                //mp不为0的时候,存放的是它的并查集下标</span></span>
<span class="line"><span>                //没修改是ind,被修改是mp[ind](也就是某个las)</span></span>
<span class="line"><span>                    ans=sz[fin(mp[ind])];</span></span>
<span class="line"><span>                    ansi=i;</span></span>
<span class="line"><span>                }</span></span>
<span class="line"><span>            }</span></span>
<span class="line"><span>            cout&lt;&lt;ansi&lt;&lt;endl;</span></span>
<span class="line"><span>        }else{</span></span>
<span class="line"><span>            for(int i=1;i&lt;=cs;i++){</span></span>
<span class="line"><span>                int a,b;</span></span>
<span class="line"><span>                cin&gt;&gt;a&gt;&gt;b;</span></span>
<span class="line"><span>                int ind=getind(a,b);</span></span>
<span class="line"><span>                if(mp[ind]&gt;0){</span></span>
<span class="line"><span>                    spl(mp[ind]);</span></span>
<span class="line"><span>                    mp[ind]=0;</span></span>
<span class="line"><span>                }else{</span></span>
<span class="line"><span>                    mp[ind]=las++;</span></span>
<span class="line"><span>                    int nw=mp[ind];</span></span>
<span class="line"><span>                    sz[nw]=1;</span></span>
<span class="line"><span>                    f[nw]=nw;</span></span>
<span class="line"><span>    /* </span></span>
<span class="line"><span>        这里需要新建                   </span></span>
<span class="line"><span>        比如原并查集下面还有元素</span></span>
<span class="line"><span>        如果直接修改原并查集,那么其下方的元素无法正确指向根节点        </span></span>
<span class="line"><span>    */</span></span>
<span class="line"><span>                    </span></span>
<span class="line"><span>                    </span></span>
<span class="line"><span>                    for(int k=0;k&lt;4;k++){</span></span>
<span class="line"><span>                        int x=a+dx[k];</span></span>
<span class="line"><span>                        int y=b+dy[k];</span></span>
<span class="line"><span>                        if(x&gt;0&amp;&amp;x&lt;=n&amp;&amp;y&gt;0&amp;&amp;y&lt;=m&amp;&amp;mp[getind(x,y)]){</span></span>
<span class="line"><span>                            uni(nw,mp[getind(x,y)]);                       </span></span>
<span class="line"><span>                        }</span></span>
<span class="line"><span>                    }</span></span>
<span class="line"><span>                    </span></span>
<span class="line"><span>                }</span></span>
<span class="line"><span>            }</span></span>
<span class="line"><span>        }</span></span>
<span class="line"><span>    }</span></span>
<span class="line"><span>}</span></span></code></pre><div class="line-numbers" aria-hidden="true" style="counter-reset:line-number 0;"><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div><div class="line-number"></div></div></div>`,10)])}]]);export{c as _pageData,l as default};