import crypto from "crypto";
import { requireAdmin } from "../../../lib/admin-auth";
export default async function handler(req,res){
 if(req.method!=="POST")return res.status(405).end();
 if(!await requireAdmin(req,res))return;
 const {CLOUDINARY_CLOUD_NAME:cloudName,CLOUDINARY_API_KEY:apiKey,CLOUDINARY_API_SECRET:secret}=process.env;
 if(!cloudName||!apiKey||!secret)return res.status(503).json({error:"Cloudinary is not configured."});
 const inquiryId=String(req.body?.inquiryId||"");
 if(!/^[0-9a-f-]{36}$/i.test(inquiryId))return res.status(400).json({error:"Choose a valid client project."});
 const timestamp=Math.floor(Date.now()/1000),folder="orvanta/deliverables";
 const params="folder="+folder+"&timestamp="+timestamp+"&type=authenticated";
 const signature=crypto.createHash("sha1").update(params+secret).digest("hex");
 return res.status(200).json({cloudName,apiKey,timestamp,folder,type:"authenticated",signature});
}