import { gql } from '@apollo/client';

export const GET_INITIAL_DATA = gql`
  query {
    settings {
      pageIcon
      footerText
      contactEmail
      githubLink
      linkedinLink
      favicon
    }
  landing {
      title
      color1
      color2
      pageDescription
      darkMode
      seoTitle
      advancedHero
      content {
        __typename
        ...ServicesBlock
        ...StackOverviewBlock
        ...ProjectsBlock
        ...StackBlock
      }
    }
  }

  fragment ProjectsBlock on ProjectsBlock {
    projects {
      page {
        title
        slug
      }
      previewImage {
        rendition(format: "webp") {
          url
        }
      }
      employer {
        title
        link
      }
      backgroundColor
    }
  }

  fragment ServicesBlock on ServicesBlock {
    services {
      title
      description
      page {
        title
        slug
      }
      previewImage {
        rendition(format: "webp") {
          url
        }
      }
      videoPreview {
        url
      }
    }
  }

  fragment StackOverviewBlock on StackOverviewBlock {
    title
    description
    icons {
      rendition(format: "webp") {
        url
      }
    }
  }

  fragment StackBlock on StackBlock {
    leftSide {
      title
      content {
        ...IconsList
        ...DescriptionBlock
      }
    }
    rightSide {
      title
      content {
        ...IconsList
        ...DescriptionBlock
      }
    }
  }

  fragment IconsList on IconsList {
    icons {
      rendition(format: "webp") {
        url
      }
    }
  }

  fragment DescriptionBlock on DescriptionBlock {
    text
  }
`;
