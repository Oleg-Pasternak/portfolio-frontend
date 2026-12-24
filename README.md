# pasternak.work

The code of my portfolio site, [pasternak.work](https://pasternak.work).

[![The home page: the name Pasternak in front of a round strip made of dots](docs/screenshots/home.jpg)](https://pasternak.work)

It is built with Next.js, React and TypeScript and published as static files.
Texts and pictures are edited in an admin panel, which is a separate project:
[portfolio-nodejs](https://github.com/Oleg-Pasternak/portfolio-nodejs)
(private). Below it is called "the backend".

## Screenshots

| Project pictures twist from one to the next | A small demo on every project page |
| :-----------------------------------------: | :--------------------------------: |
| ![A project picture in the middle of its twist, cut into bands](docs/screenshots/projects.jpg) | ![A torch lights up part of a dark room, with the code of the demo beside it](docs/screenshots/demo.jpg) |

| "Under the hood": tests that run on the page itself | The About page |
| :-------------------------------------------------: | :------------: |
| ![Two spinning strips and the numbers of the current visit](docs/screenshots/under-the-hood.jpg) | ![The words "Hi, I'm Oleg" next to a ring drawn with signs such as # and %](docs/screenshots/about.jpg) |

| The 404 page suggests what a wrong address was meant for | Spinning its zero brings up other projects |
| :------------------------------------------------------: | :----------------------------------------: |
| ![A large 404 with a ring as its zero. The address /project/aqmr was not found, and the page asks: Did you mean AQRM](docs/screenshots/404.jpg) | ![The same page in dark red with the ring tilted. It suggests the project QL Events](docs/screenshots/404-spin.jpg) |

<p align="center">
  <img src="docs/screenshots/phone-home.jpg" width="24%" alt="The home page on a phone">
  <img src="docs/screenshots/phone-projects.jpg" width="24%" alt="The projects on a phone">
  <img src="docs/screenshots/phone-about.jpg" width="24%" alt="The About page on a phone">
  <img src="docs/screenshots/phone-contact.jpg" width="24%" alt="The contact form on a phone">
</p>

## Interesting parts

- [MobiusStrip](src/components/MobiusStrip): the strip of dots on the home page.
  WebGL draws it in a web worker, so it keeps moving while the page is busy. In
  browsers that can't do that, it runs together with the rest of the page.
- [pageTransition.ts](src/utils/pageTransition.ts): a page is loaded when a link
  to it comes near the screen, and slides in when the link is clicked (View
  Transitions API).
- [twist.ts](src/components/ProjectsBlock/twist.ts): a project picture on the
  home page twists like a strip of paper, with the next picture on its back.
- [HowItWorks](src/components/CaseStudy/HowItWorks): the demos on the project
  pages. The code next to a demo shows its values while you play with it.
- [AsciiDonut](src/components/AsciiDonut): a ring drawn with signs such as # and
  %, without WebGL. It spins on the About page and is the zero on the 404 page.

All of them follow the visitor's "reduce motion" setting.

## Run it locally

You need Node.js 22, the version the live site is built with.

```bash
npm install
npm run dev
```

Open [localhost:3001](http://localhost:3001). There is nothing to configure: the
content comes from the live backend.

> [!WARNING]
> The contact form on a local site sends real messages to the live backend. To
> switch that off, see [Settings](#settings).

| Command                | What it does                                                           |
| ---------------------- | ---------------------------------------------------------------------- |
| `npm run dev`          | Starts the site on port 3001. Content is read again on every page load |
| `npm run build`        | Checks the types and writes the finished site to `out/`                |
| `npx serve@latest out` | Shows the finished site from `out/` and prints its address             |
| `npm run lint`         | Checks the code with ESLint                                            |

There are no automated tests. Before pushing, run `npm run lint` and
`npm run build`.

## Where to change things

Texts and pictures are changed in the admin panel, not in this repository. Its
address is the one in [.env](.env), with `/admin` instead of `/api/graphql`.

| On the site                                           | In the admin      |
| ----------------------------------------------------- | ----------------- |
| Home page: title, sections and their order            | **Landing page**  |
| About page                                            | **About page**    |
| Project pages, and the project cards on the home page | **Projects**      |
| Contact form: heading, choices, thank-you message     | **Contact form**  |
| 404 page: heading and text                            | **404 page**      |
| Logo, email address, social links, footer text        | **Site settings** |

Saving any of these starts a new build of the live site. The change is online
about a minute later.

A few texts are part of the code:

- The "How it works" section of the project pages. The texts and the code next to
  a demo are in [demos.ts](src/components/CaseStudy/HowItWorks/demos.ts). The
  words inside a demo are in its own file in the same folder.
- The words inside the small demos on the About page
  ([About](src/components/About)) and in the "Under the hood" section of the home
  page ([UnderTheHood](src/components/UnderTheHood)). The headings and texts next
  to them are in the admin.
- The name and the city with its clock in the footer
  ([Footer](src/components/Footer)).
- Labels and buttons, such as "Send message" or "Did you mean" on the 404 page.
  They are in the component that shows them.

### Add a project

1. Create it under **Projects** in the admin. It gets its own page.
2. Give it a preview image and a dark background colour (tab **Card**). The admin
   asks for the image, because the site can't be built without it. White text
   stands on the colour.
3. Add it to the Projects section of the **Landing page**. Now the home page
   shows it.
4. Optional: write a demo as a component in
   [HowItWorks](src/components/CaseStudy/HowItWorks) and add it to
   [demos.ts](src/components/CaseStudy/HowItWorks/demos.ts) under the project's
   slug. Without a demo, the page has no "How it works" section.

### Add a new kind of section to the home page

1. Add it to the backend as a new block, together with its type in the GraphQL
   API, and deploy the backend.
2. Add the section to the **Landing page** in the admin. The site skips a section
   it doesn't know yet.
3. Add its fields to the query in [src/graphql/index.jsx](src/graphql/index.jsx).
4. Write the component and add it to
   [src/components/index.tsx](src/components/index.tsx) under the block's GraphQL
   type name.

To remove a kind of section, go the other way: first take it off the **Landing
page**, then remove it from this code, and from the backend last. If the backend
loses it first, links to projects and icons in other sections can get lost.

## How content gets onto the site

The pages read their texts through [src/utils/content.ts](src/utils/content.ts),
with the queries from [src/graphql](src/graphql). This happens during the build,
so visitors get finished pages. Pictures are not copied: the pages load them from
the backend's file storage, so don't delete one that is still in use.

If the backend can't be reached, the build fails and the live site stays as it
is. The same happens when the site asks for a field that the backend doesn't
have; the log then says `Cannot query field`. So the order matters:

- To add a field, publish the backend first, then the site.
- To remove one, publish the site without it first, then the backend.

## Settings

| Variable              | What it is                                                                             |
| --------------------- | -------------------------------------------------------------------------------------- |
| `BACKEND_GRAPHQL_URL` | Address of the backend's GraphQL API. The live one is in [.env](.env)                  |
| `CONTACT_API_URL`     | Optional: where the contact form sends to. Normally `/api/contact` on the same backend |

Your own values go into `.env.local`, which git ignores. Restart `npm run dev`
after a change. A finished site keeps the old values until the next
`npm run build`.

To use a local backend, start portfolio-nodejs on your computer (its README says
how) and add this line. The contact form then uses the local backend too, unless
`CONTACT_API_URL` is set.

```bash
BACKEND_GRAPHQL_URL=http://localhost:3000/api/graphql
```

If you don't have the backend, this line keeps the form from sending anything. It
shows an error message instead.

```bash
CONTACT_API_URL=http://localhost:9999
```

## Publishing

Netlify builds the `master` branch and puts it online. The build command and the
Node.js version are in [netlify.toml](netlify.toml). Work on another branch and
merge it into `master` when it is ready.

## Project layout

```text
docs/          The pictures in this README
public/        Fonts, icons and other files that don't come from the backend
src/
  pages/       Home page, About page, project pages and the 404 page
  components/  The parts the pages are made of
  graphql/     Queries to the backend
  utils/       Reading the content, page transitions, cursor effect
  hooks/       React hooks
  constants/   Types of the content, the page slide animation
  styles/      Fonts, variables and shared styles
```
