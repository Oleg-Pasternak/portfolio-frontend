import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";


const client = new ApolloClient({
    link: new HttpLink({ uri: 'https://backend.karpenko.work/api/graphql/' }),
    cache: new InMemoryCache(),
});

export default client;
