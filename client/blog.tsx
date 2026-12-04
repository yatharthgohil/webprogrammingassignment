import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, type MouseEvent, type ReactNode } from "react";
import type { Route } from "./router";

interface Article {
  slug: string;
  title: string;
  summary: string;
  date: string;
  readTime: string;
  image: string;
  imageAlt: string;
  caption: string;
  body: string[];
}

const image = (name: string) => new URL(`./assets/blog/${name}`, import.meta.url).href;

export const articles: Article[] = [
  {
    slug: "bond-watches",
    title: "Shaken, not stirred: the watches of James Bond",
    summary: "From a Rolex Submariner in 1962 to Omega's titanium Seamaster, 007's wrist tells its own story.",
    date: "December 2026",
    readTime: "3 min read",
    image: image("seamaster.jpg"),
    imageAlt: "Omega Seamaster Diver 300M 007 Edition with a brown dial and titanium mesh bracelet, worn on a wrist.",
    caption: "Omega Seamaster Diver 300M 007 Edition, the watch Daniel Craig wore in No Time to Die.",
    body: [
      "When Sean Connery stepped onto the screen in Dr. No (1962), the watch on his wrist was his own Rolex Submariner. No product placement, no gadgets — just a sturdy steel dive watch that suited a spy who was as comfortable underwater as in a casino.",
      "Roger Moore's Bond turned the watch into a tool. In Live and Let Die (1973) his Submariner hid a spinning saw blade and a magnet strong enough to deflect bullets. By The Spy Who Loved Me (1977) he had switched to Seiko quartz watches, including digital models that printed secret messages.",
      "The modern era began with GoldenEye (1995). Pierce Brosnan wore a blue Omega Seamaster Professional 300M, and Omega has been on Bond's wrist ever since. Daniel Craig's films leaned into realism: the Seamaster Diver 300M 007 Edition he wore in No Time to Die (2021) is made of lightweight titanium with a mesh bracelet, much like something a working naval officer might choose.",
      "Across six decades the common thread is clear. Bond's watch is almost always a dive watch: tough, legible and quietly elegant. It is the perfect accessory for a man who might need to swim to his next meeting.",
    ],
  },
  {
    slug: "mercedes-gleitze-rolex-oyster",
    title: "The swim that made Rolex waterproof",
    summary: "In 1927, Mercedes Gleitze swam into the English Channel with a Rolex Oyster around her neck.",
    date: "December 2026",
    readTime: "3 min read",
    image: image("mercedes-gleitze.jpg"),
    imageAlt: "Black-and-white portrait of swimmer Mercedes Gleitze in the 1920s.",
    caption: "Mercedes Gleitze, the swimmer who became Rolex's first brand ambassador.",
    body: [
      "In the 1920s most wristwatches feared water and dust. Rolex founder Hans Wilsdorf wanted to change that, and in 1926 the company patented the Oyster: a case with a screw-down crown and caseback that sealed the movement like a shell.",
      "He needed proof. On 7 October 1927, Mercedes Gleitze, a London typist and long-distance swimmer, became the first British woman to swim the English Channel. Her claim was questioned, so she attempted a \"vindication swim\" two weeks later, on 21 October.",
      "This time she wore a Rolex Oyster on a ribbon around her neck. The water was bitterly cold and she was pulled from the sea hours later, a few miles short of France. The watch, however, was still keeping perfect time.",
      "Wilsdorf seized the moment. A full-page advertisement on the front of the Daily Mail celebrated \"the wonder watch that defies the elements\", and Gleitze became what many consider the first brand ambassador in watchmaking. The Oyster's sealed case later became the foundation for the Rolex Submariner dive watch, launched in 1953.",
    ],
  },
  {
    slug: "seiko-astron-quartz",
    title: "Christmas 1969: the watch that changed time",
    summary: "Seiko's Quartz Astron was the world's first quartz wristwatch, and it cost as much as a car.",
    date: "December 2026",
    readTime: "2 min read",
    image: image("astron.jpg"),
    imageAlt: "Seiko Quartz-Astron with a gold textured case, champagne dial and brown leather strap.",
    caption: "The Seiko Quartz-Astron 35SQ in 18-karat gold.",
    body: [
      "On 25 December 1969, Seiko released the Quartz Astron in Tokyo. It was the first quartz wristwatch ever sold, and it was astonishingly accurate: within about five seconds a month, when good mechanical watches might drift that much in a day.",
      "Instead of a spring and balance wheel, the Astron used a tiny quartz crystal that vibrates thousands of times per second when powered by a battery. A circuit counts those vibrations and moves the hands. That is why quartz watches tick once per second, while mechanical watches sweep.",
      "Luxury came at a price. The 18-karat gold Astron cost 450,000 yen, roughly the same as a small family car in Japan at the time.",
      "Within a decade, quartz movements became cheap enough for everyone. The so-called quartz crisis pushed many Swiss watchmakers out of business, and the survivors reinvented mechanical watches as craftsmanship and luxury rather than simple timekeeping. Every quartz watch made today descends from that Christmas launch.",
    ],
  },
];

function link(onNavigate: (route: Route) => void, route: Route) {
  return (event: MouseEvent) => { event.preventDefault(); onNavigate(route); };
}

function BlogHeader({ onNavigate, account, signedIn }: {
  onNavigate: (route: Route) => void;
  account: ReactNode;
  signedIn: boolean;
}) {
  return (
    <header className="landing__nav blog__nav">
      <a className="landing__brand" href="/" onClick={link(onNavigate, { kind: "landing" })}>Yatharth&apos;s Watch Studio</a>
      <div className="landing__links">
        <a href="/blog" aria-current="page" onClick={link(onNavigate, { kind: "blog" })}>Blog</a>
        {signedIn
          ? <a href="/designs" onClick={link(onNavigate, { kind: "designs" })}>Saved designs</a>
          : <a href="/login" onClick={link(onNavigate, { kind: "login", next: { kind: "designs" } })}>Log in</a>}
        {account}
      </div>
    </header>
  );
}

export function BlogPage({ onNavigate, account, signedIn }: {
  onNavigate: (route: Route) => void;
  account: ReactNode;
  signedIn: boolean;
}) {
  return (
    <main className="blog">
      <BlogHeader onNavigate={onNavigate} account={account} signedIn={signedIn} />
      <section className="blog__intro">
        <h1>The Journal</h1>
        <p>Short stories from the history of watches.</p>
      </section>
      <ul className="blog__list">
        {articles.map(article => (
          <li key={article.slug}>
            <a className="blog-card" href={`/blog/${article.slug}`} onClick={link(onNavigate, { kind: "article", slug: article.slug })}>
              <img src={article.image} alt="" loading="lazy" />
              <div className="blog-card__text">
                <p className="blog__meta">{article.date} · {article.readTime}</p>
                <h2>{article.title}</h2>
                <p>{article.summary}</p>
                <span className="blog-card__more">Read article <ArrowRight size={15} aria-hidden="true" /></span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}

export function BlogArticle({ slug, onNavigate, account, signedIn }: {
  slug: string;
  onNavigate: (route: Route) => void;
  account: ReactNode;
  signedIn: boolean;
}) {
  useEffect(() => { window.scrollTo(0, 0); }, [slug]);
  const index = articles.findIndex(article => article.slug === slug);
  const article = articles[index];

  if (article === undefined) {
    return (
      <main className="blog">
        <BlogHeader onNavigate={onNavigate} account={account} signedIn={signedIn} />
        <section className="blog__intro">
          <h1>Article not found</h1>
          <p><a href="/blog" onClick={link(onNavigate, { kind: "blog" })}>Back to the journal</a></p>
        </section>
      </main>
    );
  }

  const next = articles[(index + 1) % articles.length]!;

  return (
    <main className="blog">
      <BlogHeader onNavigate={onNavigate} account={account} signedIn={signedIn} />
      <article className="blog-article">
        <a className="blog-article__back" href="/blog" onClick={link(onNavigate, { kind: "blog" })}>
          <ArrowLeft size={15} aria-hidden="true" /> All articles
        </a>
        <p className="blog__meta">{article.date} · {article.readTime}</p>
        <h1>{article.title}</h1>
        <p className="blog-article__lede">{article.summary}</p>
        <figure>
          <img src={article.image} alt={article.imageAlt} />
          <figcaption>{article.caption}</figcaption>
        </figure>
        {article.body.map((paragraph, i) => <p key={i}>{paragraph}</p>)}
        <aside className="blog-article__next">
          <span className="blog__meta">Next article</span>
          <a href={`/blog/${next.slug}`} onClick={link(onNavigate, { kind: "article", slug: next.slug })}>
            {next.title} <ArrowRight size={16} aria-hidden="true" />
          </a>
        </aside>
      </article>
    </main>
  );
}
