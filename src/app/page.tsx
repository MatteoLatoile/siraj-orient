import HomeContent from "./home-content";
import { pageMetadata, jsonLd, absoluteUrl } from "@/lib/seo";

export const metadata = pageMetadata("/");

export default function HomePage() {
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": absoluteUrl("/#organization"), name: "Siraj Orient",
        url: absoluteUrl("/"), logo: absoluteUrl("/logo.png") },
      { "@type": "WebSite", "@id": absoluteUrl("/#website"), name: "Siraj Orient",
        url: absoluteUrl("/"), inLanguage: "fr", publisher: { "@id": absoluteUrl("/#organization") } }
    ]
  };
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:jsonLd(schema)}}/><HomeContent/></>;
}
