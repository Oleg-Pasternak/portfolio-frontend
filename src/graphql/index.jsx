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
        ...StackOverviewBlock
        ...ProjectsBlock
        ...StackBlock
        ...UnderTheHoodBlock
      }
    }
    contactForm {
      title
      topics
      thanksTitle
      thanksText
    }
  }

  fragment UnderTheHoodBlock on UnderTheHoodBlock {
    title
    text
    freeze {
      ...Tile
    }
    visit {
      ...Tile
    }
    api {
      ...Tile
    }
    version {
      ...Tile
    }
  }

  fragment Tile on TitleAndText {
    title
    text
  }

  fragment ProjectsBlock on ProjectsBlock {
    title
    projects {
      page {
        title
        slug
        description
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
