import { gql } from '@apollo/client';

export const GET_PROJECT_DATA = gql`
query($slug: String) {
	project (slug: $slug) {
		title
		seoTitle
		searchDescription
		description
		iosUrl
		websiteUrl
		projectLogo {
			rendition(format:"webp") {
				url
			}
		}
		mainVideoPreview {
			rendition(format: "webp") {
				url
			}
		}
		caseStudy {
			role
			tools
			team
			work
		}
		content {
			__typename
			...WideImage
			...MobilePreview
			...DesktopPreview
			...Description
		}
	}
	settings {
		pageIcon
		footerText
		contactEmail
		githubLink
		linkedinLink
		favicon
	}
}

fragment WideImage on WideImage {
	image {
			rendition(format: "webp", jpegquality: 90, webpquality: 90) {
					url
			}
	}
}

fragment MobilePreview on MobilePreview {
	images {
			rendition(format: "webp", jpegquality: 90, webpquality: 90) {
					url
			}
	}
	color
}

fragment DesktopPreview on DesktopPreview {
	images {
			rendition(format: "webp", jpegquality: 90, webpquality: 90) {
					url
			}
	}
	color1
	color2
}

fragment Description on Description {
	title
	text
}

`;

export const GET_PROJECT_SLUGS = gql`
	query {
		projects {
			slug
		}
	}
`;

export const GET_PROJECT_TOOLS = gql`
	query {
		projects {
			slug
			caseStudy {
				tools
			}
		}
	}
`;
