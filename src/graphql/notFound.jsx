import { gql } from "@apollo/client";

export const GET_NOT_FOUND = gql`
  query {
    notFound {
      title
      text
    }
  }
`;
