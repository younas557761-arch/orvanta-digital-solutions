import { getPool } from "../../lib/db";
import { ensureTechnologySchema } from "../../lib/technology-db";
import { getClient } from "../../lib/client-auth";
const clean=(v,max=3000)=>typeof v==="string"?v.trim().slice(0,max):"";
const emailOk=v=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
async function fetchGlobalTechNews(){
 const feeds=[["AI & Software","https://news.google.com/rss/search?q=AI+software+technology&hl=en-US&gl=US&ceid=US:en"],["Mobile & Devices","https://news.google.com/rss/search?q=mobile+devices+technology&hl=en-US&gl=US&ceid=US:en"],["Robotics & Space","https://news.google.com/rss/search?q=robotics+space+technology&hl=en-US&gl=US&ceid=US:en"]];
 const decode=s=>String(s||"").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g,"$1").replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();
 const results=await Promise.all(feeds.map(async ([category,url])=>{try{
  const response=await fetch(url,{headers:{"user-agent":"ORVANTA-Technology-News/1.0"},signal:AbortSignal.timeout(4500)});
  if(!response.ok)return [];
  const xml=await response.text();
  return [...xml.matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/gi)].slice(0,8).map((m,i)=>{
   const field=name=>decode(m[1].match(new RegExp("<"+name+"[^>]*>([\\s\\S]*?)</"+name+">","i"))?.[1]||"");
   const title=field("title"),link=field("link"),summary=field("description"),pub=field("pubDate"),when=Date.parse(pub);
   if(!title||!/^https:\/\//i.test(link))return null;
   return {id:"feed-"+i+"-"+category,title,category,summary:summary.replace(/<[^>]*>/g," ").slice(0,1000),source_name:"Google News",source_url:link,published_at:Number.isFinite(when)?new Date(when).toISOString():new Date().toISOString()};
  }).filter(Boolean);
 }catch{return [];}}));
 return results.flat().sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at)).slice(0,24);
}

export default async function handler(req,res){
 try{
  await ensureTechnologySchema(); const db=getPool();
  if(req.method==="GET"&&!req.query.action){
   const [products,jobs,news,comments,upcoming,makers]=await Promise.all([
    db.query("select id,maker_name,title,tagline,category,website,description,launch_date,votes,created_at from public.technology_products where status='approved' order by votes desc,created_at desc limit 60"),
    db.query("select id,company_name,title,job_type,location,budget,description,apply_email,created_at from public.technology_jobs where status='approved' order by created_at desc limit 60"),
    db.query("select id,title,category,summary,source_name,source_url,published_at from public.technology_news where status='published' order by published_at desc limit 30"),
    db.query("select c.id,c.product_id,c.author_name,c.comment,c.created_at from public.technology_product_comments c join public.technology_products p on p.id=c.product_id where p.status='approved' order by c.created_at desc limit 200"),
    db.query("select id,title,tagline,category,website,launch_date,maker_name from public.technology_products where status='approved' and launch_date >= current_date order by launch_date asc limit 40"),
    db.query("select maker_id,maker_name,count(*)::int as product_count,json_agg(json_build_object('id',id,'title',title,'category',category,'website',website) order by created_at desc) as products from public.technology_products where status='approved' group by maker_id,maker_name order by count(*) desc,maker_name asc limit 60")
   ]);
   const liveNews=await fetchGlobalTechNews();
   const combinedNews=[...news.rows,...liveNews].sort((a,b)=>Date.parse(b.published_at)-Date.parse(a.published_at)).slice(0,30);
   res.setHeader("Cache-Control","s-maxage=300, stale-while-revalidate=900");
   return res.status(200).json({products:products.rows,jobs:jobs.rows,news:combinedNews,comments:comments.rows,upcoming:upcoming.rows,makers:makers.rows});
  }
  if(req.method==="GET"&&req.query.action==="freelancers"){
   const q=await db.query("select client_id,display_name,headline,skills,bio,portfolio_url,availability,updated_at from public.technology_freelancer_profiles where visibility=true order by updated_at desc limit 100");
   return res.status(200).json({freelancers:q.rows});
  }
  const client=await getClient(req);
  if(!client)return res.status(401).json({error:"Please sign in to submit or vote."});
  if(req.method==="GET"&&req.query.action==="my-profile"){
   const q=await db.query("select display_name,headline,skills,bio,portfolio_url,availability,visibility from public.technology_freelancer_profiles where client_id=$1",[client.id]);
   return res.status(200).json({profile:q.rows[0]||null});
  }
  if(req.method==="POST"&&req.query.action==="profile"){
   const name=clean(req.body?.displayName,120),headline=clean(req.body?.headline,180),skills=clean(req.body?.skills,500),bio=clean(req.body?.bio,1600),portfolio=clean(req.body?.portfolioUrl,500),availability=clean(req.body?.availability,80),visibility=req.body?.visibility!==false;
   if(!name||!headline||!skills||bio.length<30)return res.status(400).json({error:"Enter your name, headline, skills and a bio of at least 30 characters."});
   if(portfolio&&!portfolio.toLowerCase().startsWith("https://"))return res.status(400).json({error:"Portfolio URL must start with https://"});
   const q=await db.query("insert into public.technology_freelancer_profiles(client_id,display_name,headline,skills,bio,portfolio_url,availability,visibility) select id,$2,$3,$4,$5,$6,$7,$8 from public.client_accounts where id=$1 and active=true on conflict(client_id) do update set display_name=excluded.display_name,headline=excluded.headline,skills=excluded.skills,bio=excluded.bio,portfolio_url=excluded.portfolio_url,availability=excluded.availability,visibility=excluded.visibility,updated_at=now() returning client_id,visibility",[client.id,name,headline,skills,bio,portfolio||null,availability||null,visibility]);
   if(!q.rowCount)return res.status(401).json({error:"Your account is not active."});
   return res.status(200).json({ok:true,profile:q.rows[0],message:"Freelancer profile saved."});
  }
  if(req.method==="GET"&&req.query.action==="workspace"){
   const [jobs,received,sent]=await Promise.all([
    db.query("select id,title,job_type,location,status,created_at from public.technology_jobs where client_id=$1 order by created_at desc limit 100",[client.id]),
    db.query("select a.id,a.job_id,a.applicant_name,a.proposal,a.proposed_budget,a.availability,a.status,a.created_at,j.title as job_title from public.technology_job_applications a join public.technology_jobs j on j.id=a.job_id where j.client_id=$1 order by a.created_at desc limit 200",[client.id]),
    db.query("select a.id,a.job_id,a.proposal,a.proposed_budget,a.availability,a.status,a.created_at,j.title as job_title,j.company_name from public.technology_job_applications a join public.technology_jobs j on j.id=a.job_id where a.applicant_id=$1 order by a.created_at desc limit 100",[client.id])
   ]);
   return res.status(200).json({jobs:jobs.rows,received:received.rows,sent:sent.rows});
  }
  if(req.method==="GET"&&req.query.action==="my-applications"){
   const q=await db.query("select a.id,a.job_id,a.proposal,a.proposed_budget,a.availability,a.status,a.created_at,j.title,j.company_name from public.technology_job_applications a join public.technology_jobs j on j.id=a.job_id where a.applicant_id=$1 order by a.created_at desc",[client.id]);
   return res.status(200).json({applications:q.rows});
  }
  if(req.method==="GET"&&req.query.action==="job-applications"){
   const jobId=clean(req.query.jobId,60);
   const q=await db.query("select a.id,a.job_id,a.applicant_name,a.proposal,a.proposed_budget,a.availability,a.status,a.created_at from public.technology_job_applications a join public.technology_jobs j on j.id=a.job_id where j.id=$1 and j.client_id=$2 order by a.created_at desc",[jobId,client.id]);
   return res.status(200).json({applications:q.rows});
  }
  if(req.method==="PATCH"&&req.query.action==="application-status"){
   const id=clean(req.body?.applicationId,60),status=clean(req.body?.status,20);
   if(!["shortlisted","accepted","declined"].includes(status))return res.status(400).json({error:"Invalid application status."});
   const q=await db.query("update public.technology_job_applications a set status=$1 from public.technology_jobs j where a.id=$2 and a.job_id=j.id and j.client_id=$3 returning a.id,a.status",[status,id,client.id]);
   if(!q.rowCount)return res.status(404).json({error:"Application not found or you do not own this job."});
   return res.status(200).json({ok:true,application:q.rows[0]});
  }
  if(req.method==="POST"&&req.query.action==="apply"){
   const jobId=clean(req.body?.jobId,60),proposal=clean(req.body?.proposal,4000),budget=clean(req.body?.proposedBudget,100),availability=clean(req.body?.availability,120);
   if(proposal.length<30)return res.status(400).json({error:"Please write a proposal of at least 30 characters."});
   const q=await db.query("insert into public.technology_job_applications(job_id,applicant_id,applicant_name,proposal,proposed_budget,availability) select j.id,c.id,c.full_name,$3,$4,$5 from public.technology_jobs j join public.client_accounts c on c.id=$2 where j.id=$1 and j.status='approved' and j.client_id<>c.id and c.active=true on conflict(job_id,applicant_id) do nothing returning id,status",[jobId,client.id,proposal,budget||null,availability||null]);
   if(!q.rowCount)return res.status(409).json({error:"You may have already applied, or this opportunity is unavailable."});
   return res.status(201).json({ok:true,application:q.rows[0],message:"Your proposal has been sent to the opportunity owner."});
  }
  if(req.method==="POST"&&req.query.action==="report"){
   const kind=clean(req.body?.kind,20),id=clean(req.body?.contentId,60),reason=clean(req.body?.reason,500);
   if(!["product","job"].includes(kind)||reason.length<8)return res.status(400).json({error:"Choose a reason and provide at least 8 characters."});
   const table=kind==="product"?"technology_products":"technology_jobs";
   const q=await db.query("insert into public.technology_content_reports(reporter_id,content_kind,content_id,reason) select $1,$2,x.id,$4 from public."+table+" x where x.id=$3 and x.status='approved' on conflict do nothing returning id",[client.id,kind,id,reason]);
   if(!q.rowCount)return res.status(409).json({error:"Listing unavailable or already reported by you."});
   return res.status(201).json({ok:true,message:"Report received. Thank you for helping keep the community safe."});
  }
  if(req.method==="POST"&&req.query.action==="comment"){
   const productId=clean(req.body?.productId,60),comment=clean(req.body?.comment,1200);
   if(comment.length<3)return res.status(400).json({error:"Comment must be at least 3 characters."});
   const q=await db.query("insert into public.technology_product_comments(product_id,client_id,author_name,comment) select p.id,c.id,c.full_name,$3 from public.technology_products p join public.client_accounts c on c.id=$2 where p.id=$1 and p.status='approved' and c.active=true returning id,product_id,author_name,comment,created_at",[productId,client.id,comment]);
   if(!q.rowCount)return res.status(404).json({error:"Product unavailable or account inactive."});
   return res.status(201).json({ok:true,comment:q.rows[0]});
  }
  if(req.method==="POST"&&req.query.action==="vote"){
   const id=clean(req.body?.productId,60);
   const q=await db.query("with inserted as (insert into public.technology_product_votes(product_id,client_id) select id,$2 from public.technology_products where id=$1 and status='approved' on conflict do nothing returning product_id) update public.technology_products p set votes=p.votes+1 from inserted i where p.id=i.product_id returning p.id,p.votes",[id,client.id]);
   if(!q.rowCount)return res.status(409).json({error:"You have already voted or this product is unavailable."});
   return res.status(200).json({ok:true});
  }
  if(req.method==="POST"){
   const b=req.body||{},kind=clean(b.kind,20);
   if(kind==="product"){
    const title=clean(b.title,160),tagline=clean(b.tagline,240),category=clean(b.category,80),website=clean(b.website,500),description=clean(b.description,3000),launchDate=clean(b.launchDate,10);
    if(!title||!tagline||!category||!website.toLowerCase().startsWith("https://")||description.length<30)return res.status(400).json({error:"Complete all product fields. Website must start with https:// and description needs at least 30 characters."});
    const q=await db.query("insert into public.technology_products(maker_id,maker_name,title,tagline,category,website,description,launch_date,status) select id,full_name,$2,$3,$4,$5,$6,$7,'approved' from public.client_accounts where id=$1 and active=true returning id",[client.id,title,tagline,category,website,description,launchDate||null]);
    if(!q.rowCount)return res.status(401).json({error:"Your account is not active."});
    return res.status(201).json({ok:true,id:q.rows[0].id,message:"Your product is now published on ORVANTA Technology."});
   }
   if(kind==="job"){
    const title=clean(b.title,160),company=clean(b.company,180),jobType=clean(b.jobType,40),location=clean(b.location,120),budget=clean(b.budget,100),description=clean(b.description,3000),applyEmail=clean(b.applyEmail,254);
    if(!title||!company||!jobType||!location||description.length<30||!emailOk(applyEmail))return res.status(400).json({error:"Complete the required job fields and enter a valid contact email."});
    const q=await db.query("insert into public.technology_jobs(client_id,company_name,title,job_type,location,budget,description,apply_email,status) select id,$2,$3,$4,$5,$6,$7,$8,'approved' from public.client_accounts where id=$1 and active=true returning id",[client.id,company,title,jobType,location,budget||null,description,applyEmail]);
    if(!q.rowCount)return res.status(401).json({error:"Your account is not active."});
    return res.status(201).json({ok:true,id:q.rows[0].id,message:"Your opportunity is now published on ORVANTA Technology."});
   }
   return res.status(400).json({error:"Unknown submission type."});
  }
  return res.status(405).json({error:"Method not allowed"});
 }catch(e){console.error("Technology API:",e.message);return res.status(500).json({error:"Technology service is temporarily unavailable."});}
}
