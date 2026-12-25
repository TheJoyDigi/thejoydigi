import { MarketingEngineerEpisode } from "@/components/podcast/the-marketing-engineer/episode-page";
import { episodePaths, episodeProps } from "@/lib/podcasts";

export default MarketingEngineerEpisode;
export const getStaticPaths = episodePaths("the-marketing-engineer");
export const getStaticProps = episodeProps("the-marketing-engineer");
