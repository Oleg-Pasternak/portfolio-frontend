import { Img } from "src/components/ui/Img";
import { PageLink } from "src/components/ui/PageLink";
import { Rendition } from "src/constants/interfaces";

interface HeaderProps {
  logo: {
    rendition: Rendition;
    svg?: boolean;
  };
  contactEmail: string;
  darkMode?: boolean;
}

const Header = (props: HeaderProps) => {
  return (
    <header className={props.darkMode ? "header header-dark" : "header"}>
      <PageLink href="/">
        <Img image={props.logo} svg={true} />
      </PageLink>
      <PageLink href="/about">
        <span>ABOUT</span>
      </PageLink>
    </header>
  );
};

export default Header;
