import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";

// Only used in getStaticProps/getStaticPaths, so requests happen at build time.
const client = new ApolloClient({
  link: new HttpLink({ uri: process.env.BACKEND_GRAPHQL_URL }),
  cache: new InMemoryCache(),
});

export default client;
