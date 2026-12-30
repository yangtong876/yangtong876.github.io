'use strict';
(() => {
  const owner='yangtong876', repo=owner+'.github.io', prefix='/repos/'+owner+'/'+repo;
  const {build,validate}=SiteBuilder;
  const conflict='远端已有新版本。为避免覆盖，已停止发布。请先导出草稿，再重新载入线上版本。';
  function files(d,media={}){
    validate(d);
    const html=build(d);
    const json=JSON.stringify(d,null,2)+'\n';
    if(json.length>600000)throw Error('文字内容过长，请缩短后重试。');
    const assets=new Set([d.profile.portrait,d.cv,...[...d.topics,...d.papers,...d.news].map(x=>x.image).filter(Boolean)]);
    const batch=[{path:'index.html',content:html},{path:'admin/content.json',content:json}];
    let size=0;
    for(const [path,data] of Object.entries(media)){
      if(!assets.has(path)) continue;
      const ext=path===d.cv?'application/pdf':'image/webp';
      const head='data:'+ext+';base64,';
      if(!data.startsWith(head))throw Error('附件格式有误，请重新选择。');
      const b64=data.slice(head.length);
      if((size+=b64.length)>24000000||!/^[A-Za-z0-9+/]+={0,2}$/.test(b64))throw Error('附件过大或内容损坏。');
      const signature=atob(b64.slice(0,24));
      if(path===d.cv?!signature.startsWith('%PDF-'):!(signature.startsWith('RIFF')&&signature.slice(8,12)==='WEBP'))throw Error('附件类型不匹配。');
      batch.push({path,b64});
    }
    return batch;
  }
  function client(token,request=fetch){
    if(!token)throw Error('请先登录。');
    const call=async(path,method='GET',body,raw=false)=>{
      const r=await request('https://api.github.com'+path,{
        method,redirect:'error',credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(55000),
        headers:{Authorization:'Bearer '+token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json',...(body?{'Content-Type':'application/json'}:{})},
        body:body?JSON.stringify(body):undefined
      });
      if(!r.ok){
        if(r.status===401)throw Error('GitHub 授权已失效，请重新登录。');
        if(r.status===403||r.status===404)throw Error('GitHub 拒绝访问。请检查账号、仓库范围及 Contents 读写权限。');
        if(r.status===409||r.status===422)throw Error(conflict);
        throw Error('GitHub 请求失败（'+r.status+'），请稍后重试。');
      }
      return raw?r.text():r.json();
    };
    const head=async()=>{const r=await call(prefix+'/git/ref/heads/main');return r.object.sha;};
    async function load(){
      const user=await call('/user');
      if(user.login.toLowerCase()!==owner)throw Error('请使用站点所有者 '+owner+' 登录。');
      const sha=await head();
      const read=file=>call(prefix+'/contents/'+file+'?ref='+sha,'GET',null,true);
      const [source,html]=await Promise.all([read('admin/content.json'),read('index.html')]);
      const data=validate(JSON.parse(source));
      const aligned=build(data).replace(/\r\n/g,'\n').trim()===html.replace(/\r\n/g,'\n').trim();
      return {sha,data,aligned};
    }
    async function publish({sha,data,media}){
      if(!/^[a-f0-9]{40}$/.test(sha))throw Error('当前版本号无效。请刷新页面。');
      const original=await load();
      if(original.sha!==sha)throw Error(conflict);
      if(!original.aligned)throw Error('线上页面有独立修改或后台版本过旧，请刷新后核对。');
      const batch=files(data,media);
      if(JSON.stringify(data)===JSON.stringify(original.data)&&batch.length===2)throw Error('没有需要发布的更改。');
      const before=await call(prefix+'/git/commits/'+sha);
      const tree=[];
      for(const file of batch){
        const item={path:file.path,type:'blob',mode:'100644'};
        if(file.b64){
          const blob=await call(prefix+'/git/blobs','POST',{content:file.b64,encoding:'base64'});
          item.sha=blob.sha;
        }else item.content=file.content;
        tree.push(item);
      }
      const created=await call(prefix+'/git/trees','POST',{base_tree:before.tree.sha,tree});
      if(created.sha===before.tree.sha)throw Error('没有需要发布的更改。');
      const commit=await call(prefix+'/git/commits','POST',{message:'Update academic homepage from site editor',tree:created.sha,parents:[sha]});
      const ref=await call(prefix+'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
      if(ref.object.sha!==commit.sha)throw Error('请刷新核对远端版本。');
      return {sha:commit.sha};
    }
    return {load,publish};
  }
  globalThis.AcademicRepo={client,files};
})();
