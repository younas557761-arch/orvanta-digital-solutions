import { useEffect } from "react";
export default function Home() {
  useEffect(() => { window.location.replace("/index.html"); }, []);
  return <main style={{fontFamily:"system-ui",padding:"3rem"}}><h1>ORVANTA Digital Solutions</h1><p>Opening the website…</p><a href="/index.html">Open website</a></main>;
}
