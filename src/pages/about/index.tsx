import React from "react";
import Head from "next/head";
import AsciiDonut from "src/components/AsciiDonut";
import { Contact } from "src/components/Contact";
import Footer from "src/components/Footer";
import Header from "src/components/Header";
import { getSiteData, type SiteData } from "src/utils/content";
import { WebsiteSettings, Landing } from "src/constants/interfaces";

const About = (props: { query_data: SiteData }) => {
	const settings: WebsiteSettings = props.query_data.settings;
	const landing: Landing = props.query_data.landing;

	return (
		<div className="about-page">
			<Head>
				<title>{landing.seoTitle ? landing.seoTitle : landing.title}</title>
				<link rel="icon" href={settings.favicon?.rendition?.url} />
			</Head>
			<Header logo={settings.pageIcon} contactEmail={settings.contactEmail} />
			<main>
				<div className="about-page-description">
					<div className="about-page-description__l">
						<h1>About</h1>
						<p>
							Hello! I&apos;m Oleg Pasternak.
							<br />
							Full stack developer based in Kyiv, Ukraine. I specialize in
							creating web applications that are not only functional but also
							visually appealing.
						</p>
					</div>
					<div className="about-page-description__r">
						<AsciiDonut />
					</div>
				</div>
				{/* <div className="about-page-skills">
                  <h2>Skills</h2>
                  <ul>
                    <li>JavaScript</li>
                    <li>TypeScript</li>
                    <li>React</li>
                    <li>Next.js</li>
                    <li>GraphQL</li>
                    <li>Node.js</li>
                    <li>CSS / SCSS / Tailwind CSS</li>
                    <li>HTML5</li>
                  </ul>
                </div> */}
			</main>
			<Contact email={settings.contactEmail} />
			<Footer
				footerText={settings.footerText}
				contactEmail={settings.contactEmail}
				githubLink={settings.githubLink}
				linkedinLink={settings.linkedinLink}
			/>
		</div>
	);
};

export default About;

export async function getStaticProps() {
	return { props: { query_data: await getSiteData() } };
}
