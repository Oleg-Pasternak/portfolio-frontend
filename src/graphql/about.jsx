import { gql } from "@apollo/client";

export const GET_ABOUT = gql`
  query {
    about {
      titleFirstLine
      titleSecondLine
      job
      place
      story
      toolsHeading
      siteTools
      rulesHeading
      speed {
        title
        text
      }
      movement {
        title
        text
      }
      whole {
        title
        text
      }
      seoTitle
      seoDescription
    }
  }
`;
