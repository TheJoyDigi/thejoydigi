import { GetStaticProps } from "next";
import { MarketingEngineerShow } from "@/components/podcast/the-marketing-engineer/show-page";
import { getShow } from "@/lib/podcasts";

export default MarketingEngineerShow;
export const getStaticProps: GetStaticProps = async () => ({ props: { show: getShow("the-marketing-engineer") } });
