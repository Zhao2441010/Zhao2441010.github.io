---
title: "并查集"
permalink: "/article/d7ceb5bd/"
layout: "KnowledgeLayout"
domain: "zhuxian"
articleId: "d7ceb5bd"
created: "2026-08-09T12:16:01.186Z"
updated: "2026-12-16T11:23:08.859Z"
---
`改自联合集训教案`

---

#用法: 并查集是维护**同类**或**联通**关系的数据结构

#两种优化 : **路径压缩**,**按秩合并** 
	**路径压缩**是**忽略具体加入顺序,只保留关系**
	**按秩合并**是**降低树的高度**

#其他并查集 :**带权并查集**,持久化并查集,可撤销并查集

#题单 :https://www.luogu.com.cn/training/1069843#problems

___
#### 举例:
.	已知a和b同班,b和d同班......如何快速求出x和y**是不是同班同学**
.	图上某些点在不在一个**联通块**也就是能不能到达

___

## 普通并查集O(1~n): 便于理解,实际不用,速度很慢
用**最上层(根节点)的标号表示集合**
所有元素都可以找到根节点<img src="../../assets/373485ad4a1d785d39422bfe.png" alt="">
## 每次合并,把x的**根节点fx**添加到y的**根节点fy**
<img src="../../assets/1c7945d7d16f16b31aae12d7.png" alt="">


```
const int N= +9;

int f[N];//f[i]是i的上一级节点,f[i]==i说明该节点是根节点
int sz[N];//sz[i]记录集合i有多少元素

void init(){
	for(int i=0;i<N;i++){
		f[i]=i;//i自己就是一个集合
		sz[i]=1;//元素一个
	}
}

int fin(int x){
	if(x==f[x]){
	//找到根节点 ->根节点i的下标就代表这个集合
	//一个集合中所有的元素最终都能找到根节点i
		return x;
	}
	return fin(f[x]);
	//没有路径压缩,逐层向上找
}

void uni(int x,int y){
	int fx=fin(x),fy=fin(y);
	//先找他们分别属于哪个集合
	if(fx==fy)return ;
	//属于同一个,避免重复合并
	f[fx]=fy;
	//把x的根节点加到y的根节点上
	//注意,我们在加入时不考虑具体是通过谁加入,而是直接加在根节点
	
	sz[fy]+=sz[fx];
	//把fx的元素数量加到fy上
}
```

## 路径压缩O(1):查找后将路径节点都添加到根节点上
<img src="../../assets/d76042c073c1cbb7fd6ce777.jpg" alt="">

只需要fin的修改一行

```
int fin(int x){
    if(x==f[x]){
        return x;
    }
    return f[x]=fin(f[x]);
    //路径压缩,将路径上的点加到根节点上
}
```

## 按秩合并O(α):将低树加到"高树的根节点"上
<img src="../../assets/cc091c3eb82327da90635c1b.jpg" alt="">

新增ran数组记录rank->最高的树高

```
int f[N];
int sz[N];
int ran[N];

void init(){
    for(int i=0;i<N;i++){
        f[i]=i;
        sz[i]=1;  
        ran[i]=0;
    }
}


void uni(int x,int y){
    int fx=fin(x),fy=fin(y);
    if(fx==fy)return ;
    if(ran[fx]==ran[fy]){
    //只有秩相等才加1
        f[fx]=fy;//把fx加到fy上
        sz[fy]+=sz[fx];
        ran[fy]++;//被加的秩+1
    }
    else if(ran[fx]>ran[fy]){
    //把低秩的加到高秩上面
        f[fy]=fx;
        sz[fx]+=sz[fy];
    }
    else{
        f[fx]=fy;
        sz[fy]+=sz[fx];
    }
}

```

ps:
    **一般情况下,只使用路径压缩即可
    使用按秩合并一般不能使用路径压缩(路径压缩破坏了按秩合并的信息)**

## 带权并查集

我们维护的并查集既有同类关系,也有**权值信息**
1.信息**可以传递到根节点**,那么可以用**路径合并或按秩压缩**
	 **不能传递**,那么**只能用按秩压缩**
#传递的意思是当前节点相对于父节点的信息可以通过路径转化为相对根节点的信息

2.要在**查找(fin),初始化(init)和合并(uni)时正确维护权值信息**
**初始化**的维护是要**节点存储信息是自己的信息**
**查找**的维护是在**路径压缩时将信息维护成为相对根节点信息**或者取得值
**合并**的维护是在**合并x,y时由x,y的信息正确合并根节点fx,fy的信息**

https://www.luogu.com.cn/problem/P2024
<img src="../../assets/d77bc246f1644f56170fcaa4.png" alt="">

```
环形   a->b->c->a
    用一种动物去表示其他的动物
    同类距离0 食物距离1,天敌距离2
那么 
	用dis[x]存x与父节点关系
	0同类,1 x是父节点食物,2 x吃父
	
	关系传递是(dis[a]+dis[b])mod3
	
在init中正确让节点指向自己

void init(){
	for(int i=1;i<N;i++){
        f[i]=i;
        dis[i]=0;
        //自己和自己同类
    }
}
	
在fin中维护路径压缩:
int fin(int x){
    if(x==f[x]){
        return x;
    }
    int fx=fin(f[x]);
	//将父节点压到根节点上
    dis[x]=(dis[x]+dis[f[x]])%3;
	//由自己相对于父节点,父节点相对于根节点的信息
	//将自己的信息更新为相对根节点的信息
    return f[x]=fx;
}

在uni中由x,y的信息正确合并fx,fy
void uni(int x,int y,int val){
//x到y的关系是val
    int fx=fin(x),fy=fin(y);
    if(fx==fy)return ;

    //x->fx的关系是dis[x]
    //y->fy的关系是dis[y]
    //x->y的关系是val
    
    //把fx加到fy上 fx->fy

    //x->fy是dis[x]+dis[fx]
    //       x->fx  fx->fy

    //   也是val+dis[y]
	//      x->y y->fy
	
    f[fx]=fy;

    dis[fx]=((val+dis[y]-dis[x])%3+3)%3;
}



void solve(){

    int n,q;
    cin>>n>>q;

    for(int i=1;i<=n;i++){
        f[i]=i;
        dis[i]=0;
    }

    int num=0;

    while(q--){
    
        int md,x,y;
        cin>>md>>x>>y;

        if(x>n||y>n||x<0||y<0){
            num++;
            continue;
        }
        
        int fx=fin(x),fy=fin(y);

        if(md==1){
            if(fx==fy){
            //已经在一个集合
                if(dis[x]==dis[y]){
                    // cout<<"YES"<<endl;
                }else{
                    // cout<<"NO"<<endl;
                    num++;
                }
            }else{
                // cout<<"YES"<<endl;
                uni(x,y,0);
            }
        }else{
            if(fx==fy){
            //已经在一个集合
            
                //x->root dis[x]
                //y->root dis[y]
                //x->root=x->y->root

                int disxy=((dis[x]-dis[y])%3+3)%3;

                if(disxy==2){
                    // cout<<"YES"<<endl;
                }else{
                    // cout<<"NO"<<endl;
                    num++;
                }
            }else{
                // cout<<"YES"<<endl;
                uni(x,y,2);
                //x吃y,x到y距离2
            }
        }
    }
    cout<<num<<endl;
}
```


https://acm.hdu.edu.cn/contest/problem?cid=1235&pid=1011
<img src="../../assets/effade443d5124857fb9463d.png" alt="">

```
//我们有若干组xi+xj=2c按照顺序给出
//根据已有的条件去判断
//对于正确的,我们加入已有条件
//对于错误的,我们不进行额外处理

//根据一组xi+xj=val1,我们可以写出xj=val1-k1*xi k1=1的表达式
//用xi去表示xj
//  下一组xj+xk=val2,那么xk=val2-k2*xj k2=1
//  带入xj=val1-1*xi,那么xk=val2-k2*(val1-k1*xi)
//                      xk=(val2-val1)- (-1*k1*k2) xi

//那么,我们可以选择一个点作为根节点来表示其他的x
//他们之间的信息可以通过xk=(val2-val1)- (-1*k1*k2) xi来传递

//不妨设计并查集状态为 x[i]=vali-ki*x[f[i]]
struct node{
    int fa;
    int val;
    int k;
//a[i]=val-k*a[fa]
}a[N];

对于init的维护
void init(int n){
    for(int i=1;i<=n;i++){
    //a[i]=0- -1*a[i]
        a[i].fa=i;
        a[i].val=0;
        a[i].k=-1;
        
        //本题额外维护的信息
        //分别表示是否有值与数值
        hav[i]=0;
        ans[i]=INF;
    }
}

对于fin的维护  路径压缩的维护
int fin(int x){
    if(a[x].fa==x){
        return x;
    }
    else{
        int rt=fin(a[x].fa);
        //先把自己的父节点压到根上
        //通过xk=(val2-val1)- (-1*k1*k2) xi来更新val,k
        a[x].val=a[x].val-a[x].k*a[a[x].fa].val;
        a[x].k=-1*a[x].k*a[a[x].fa].k;
        a[x].fa=rt;
        return rt;
    }

}

对uni的维护
这里是根据x和y去合并fx和fy
需要正确处理fx和fy的关系
void uni(int x,int y,int val){
//把y合并到x上
    int fx=fin(x),fy=fin(y);
    if(fx==fy)return ;
    
    //ax+ay=val
    //ax=vx-kx arx
    //ay=vy-ky ary
    //根据这三个表达式去求arx和ary的关系式

    //输入x与y,实际合并fx与fy
    //用fx表示fy

    a[fy].val=(a[x].val+a[y].val-val)/a[y].k;
    a[fy].k=a[x].k/a[y].k;
    a[fy].fa=fx;
  
    hav[fy]=0;

}

本题对于赋值和求值
只需要持续维护根节点的值即可
其他节点可以根据算式计算
void up(int x,int val){
//a[x]=val,根据关系式更新根节点的值

    int fx=fin(x);
    hav[fx]=1;
    ans[fx]=(a[x].val-val)/a[x].k;
}
int getval(int x){
//根据根节点的值求a[x]的值
    int fx=fin(x);
    if(!hav[fx])return INF;
    return a[x].val-a[x].k*ans[fx];
}

对于求值的情况
1.ax+ax=val
2.ax和ay已经在一个并查集
	如果属于同一个集合
	那么,可以表述为矩阵
	x   y   root   val
	1        kx    vx
		1    ky    vy
	1   1          val
如果kx+ky==0,两秩,判断无解或者不成立
否则,三秩矩阵,可以计算

code:

void solve(){

    int n,m;
    cin>>n>>m;

    for(int i=1;i<=n;i++){
    
        a[i].fa=i;
        a[i].val=0;
        a[i].k=-1;
        //a[i]= 0 - -1*a[i]
        ans[i]=INF;
        hav[i]=0;
        
    }

    int k=0;

    for(int i=1;i<=m;i++){
    
        int x,y,val;
        cin>>x>>y>>val;

        x=(x+k-1)%n +1;
        y=(y+k-1)%n +1;
        val=(val+k)%moc +1;
        //题目中要求对x,y,val特殊处理

        if(x==y){
        //赋值或者判断正误
            int xval=getval(x);
            if(xval==INF){
            
                cout<<"Yes"<<endl;
                k++;
                up(x,val);
                
            }else{
                if(xval==val){
                    cout<<"Yes"<<endl;
                    k++;
                }else{
                    cout<<"No"<<endl;
                }
            }
            continue;
        }

        int fx=fin(x),fy=fin(y);
        
        if(fx==fy){
        //在相同的集合,求值或者判断正误

            if(hav[fx]){
                int xv=getval(x);
                int yv=getval(y);
                if(xv+yv==val*2){
                    cout<<"Yes"<<endl;
                    k++;
                }else{
                    cout<<"No"<<endl;
                }
            }else{
            //现在三秩矩阵
            //  x    y    root    val
            //  1         kx      vx
            //       1    ky      vy
            //  1    1            val

                if(a[x].k+a[y].k==0){
                    if(a[x].val+a[y].val==val*2){
                        cout<<"Yes"<<endl;
                        k++;
                    }else{
                        cout<<"No"<<endl;
                    }
                }
                else{
                    cout<<"Yes"<<endl;
                    k++;
                    up(fx,(a[x].val+a[y].val-val*2)/(a[x].k+a[y].k));
                }
            }
        }  
        else{
        //在不同的集合
            if(hav[fx]&&hav[fy]){
            //都有值,值相等满足原有就合并
                if(getval(x)+getval(y)==val*2){
                    cout<<"Yes"<<endl;
                    k++;
                    uni(x,y,val*2);
                }else{
                    cout<<"No"<<endl;
                }
            }
            else{
            //没有取值的约束,可以合并
                cout<<"Yes"<<endl;
                k++;
                if(hav[fx]){
                    uni(x,y,val*2);
                }else if(hav[fy]){
                    uni(y,x,val*2);
                }else{
                    uni(x,y,val*2);
                }
            }
        }
    }
// for(int i=1;i<=n;i++){
//     cout<<i<<" "<<a[i].val<<" "<<a[i].k<<" "<<a[i].fa<<endl;
//     cout<<getval(i)<<endl;
// }
}
```


## 题目

#基础题四道
https://www.luogu.com.cn/problem/P3367
```
模板题

普通并查集会超时,50分
加上路径压缩或按秩合并均可AC

void solve(){
	int n,m;
    cin>>n>>m;
    init();
    while(m--){
        int md,x,y;
        cin>>md>>x>>y;
        if(md==1){
            uni(x,y);
        }else{
            int fx=fin(x),fy=fin(y);
            if(fx==fy){
                cout<<"Y"<<endl;
            }else{
                cout<<"N"<<endl;
            }
        }
    }
}
```


https://www.luogu.com.cn/problem/P3366
```
生成树 判断点是否已经加入

struct edge{
    int l,r,val;
}e[N];
bool cmp(edge&a,edge&b){
    return a.val<b.val;
}

int bc[N];
int find(int x){
    if(x==bc[x])return x;
    return bc[x]=find(bc[x]);
}

int n,m;

signed main(){
    cin>>n>>m;

    for(int i=1;i<=n;i++){
        bc[i]=i;
    }

    for(int i=1;i<=m;i++){
        cin>>e[i].l>>e[i].r>>e[i].val;
    }

    sort(e+1,e+1+m,cmp);

    int num=0;
    int ans=0;
    for(int i=1;i<=m;i++){
        int ll=find(e[i].l);
        int rr=find(e[i].r);

        if(ll==rr)continue;
        bc[ll]=rr;
        //很简单的判断
        
        ans=ans+e[i].val;
        num++;
        if(num==n-1)break;
    }
    if(num==n-1)cout<<ans<<endl;
    else cout<<"orz"<<endl;

}
```


https://www.luogu.com.cn/problem/P1621
```
加上一些条件判断的简单并查集使用

int bc[N];


bool is[N];
vector<int>prime;
vector<int>pr;

int l,r,p;

void pre(){
//欧拉筛求所有素数
    for(int i=2;i<N;i++){
        if(!is[i]){
            prime.push_back(i);
            if(i>=p)pr.push_back(i);
            //pr记录大于p的素数
        }
        for(int j=0;j<prime.size()&&prime[j]*i<N;j++){
            is[prime[j]*i]=1;
            if(i%prime[j]==0)break;
        }
    }
}

int find(int x){
    if(bc[x]==x)return x;
    else return bc[x]=find(bc[x]);
}

signed main(){
ios::sync_with_stdio(0),cin.tie(0),cout.tie(0);

    cin>>l>>r>>p;
    
    pre();
    
    for(int i=1;i<=1e5;i++){
        bc[i]=i;
        //初始化
    }

	//埃氏筛时间复杂度O(lognlogn)
    for(auto t:pr){
        int fs=0;
        for(int i=t;i<=r;i+=t){
            if(i<l)continue;
            if(!fs)fs=i;
            if(find(i)!=find(fs)){
                bc[find(i)]=find(fs);
            }
        }
    }
    int ans=0;
    for(int i=l;i<=r;i++){
        if(i==bc[i])ans++;
    }

    cout<<ans<<endl;
}
```


https://www.luogu.com.cn/problem/P3820
```
并查集记录数量+不能随意改变现有并查集节点

const int N=2e6 +9;

int f[N],sz[N];

int fin(int x){
    if(x==f[x])return x;
    return f[x]=fin(f[x]);
}

void uni(int x,int y){
    int fx=fin(x),fy=fin(y);
    if(fx==fy)return ;
    f[fx]=fy;
    sz[fy]+=sz[fx];
}

void spl(int x){
//不会破坏联通,所以可以直接减
    int fx=fin(x);
    sz[fx]--;
}


int n,m;
int las;
int mp[N];
int dx[4]={0,0,1,-1};
int dy[4]={1,-1,0,0};

int getind(int x,int y){
//二维映射到一维
    return (x-1)*m+y;
}

void solve(){


    cin>>n>>m;

    for(int i=1;i<=n;i++){
        for(int j=1;j<=m;j++){
            int ind=getind(i,j);
            char c;
            cin>>c;
            if(c=='.')mp[ind]=ind;
            //mp记录这个位置对应的并查集标号
            //后面使用新增避免破坏原树形结构
            else mp[ind]=0;

            sz[ind]=1;
            f[ind]=ind;
            las=ind+1;
        }
    }

    for(int i=1;i<=n;i++){
        for(int j=1;j<=m;j++){
            int ind=getind(i,j);
            if(mp[ind]){
                for(int k=0;k<4;k++){
                    int x=i+dx[k];
                    int y=j+dy[k];
                    if(x>0&&x<=n&&y>0&&y<=m&&mp[getind(x,y)]){
		                uni(ind,getind(x,y));                     
		                //合并现有温泉
                    }
                }
            }
        }
    }

    int q;
    cin>>q;
    while(q--){
        int md,cs;
        cin>>md>>cs;
        if(md==1){
            int ans=0,ansi=1;
            for(int i=1;i<=cs;i++){
                int a,b;
                cin>>a>>b;
                int ind=getind(a,b);
                if(mp[ind]>0&&sz[fin(mp[ind])]>ans){
                //mp不为0的时候,存放的是它的并查集下标
                //没修改是ind,被修改是mp[ind](也就是某个las)
                    ans=sz[fin(mp[ind])];
                    ansi=i;
                }
            }
            cout<<ansi<<endl;
        }else{
            for(int i=1;i<=cs;i++){
                int a,b;
                cin>>a>>b;
                int ind=getind(a,b);
                if(mp[ind]>0){
                    spl(mp[ind]);
                    mp[ind]=0;
                }else{
                    mp[ind]=las++;
                    int nw=mp[ind];
                    sz[nw]=1;
                    f[nw]=nw;
    /* 
        这里需要新建                   
        比如原并查集下面还有元素
        如果直接修改原并查集,那么其下方的元素无法正确指向根节点        
    */
                    
                    
                    for(int k=0;k<4;k++){
                        int x=a+dx[k];
                        int y=b+dy[k];
                        if(x>0&&x<=n&&y>0&&y<=m&&mp[getind(x,y)]){
                            uni(nw,mp[getind(x,y)]);                       
                        }
                    }
                    
                }
            }
        }
    }
}

```
