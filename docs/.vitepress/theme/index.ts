import DefaultTheme from 'vitepress/theme-without-fonts'
import Layout from './Layout.vue'
import MarketplaceSearch from './components/MarketplaceSearch.vue'
import ShowcaseGallery from './components/ShowcaseGallery.vue'
import HomeIntroVideo from './components/HomeIntroVideo.vue'
import AgentCrew from './components/AgentCrew.vue'
import CapabilityCaveat from './components/CapabilityCaveat.vue'
import '@fontsource-variable/geist'
import './styles.css'
import HomePage from './components/HomePage.vue'
import './minimal-extensions.css'

export default {
  extends: DefaultTheme,
  Layout,
  enhanceApp({ app }) {
    app.component('HomePage', HomePage)
    app.component('MarketplaceSearch', MarketplaceSearch)
    app.component('ShowcaseGallery', ShowcaseGallery)
    app.component('HomeIntroVideo', HomeIntroVideo)
    app.component('AgentCrew', AgentCrew)
    app.component('CapabilityCaveat', CapabilityCaveat)
  },
}
