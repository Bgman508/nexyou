/**
 * pages.config.js - Page routing configuration
 * 
 * This file is AUTO-GENERATED. Do not add imports or modify PAGES manually.
 * Pages are auto-registered when you create files in the ./pages/ folder.
 * 
 * THE ONLY EDITABLE VALUE: mainPage
 * This controls which page is the landing page (shown when users visit the app).
 * 
 * Example file structure:
 * 
 *   import HomePage from './pages/HomePage';
 *   import Dashboard from './pages/Dashboard';
 *   import Settings from './pages/Settings';
 *   
 *   export const PAGES = {
 *       "HomePage": HomePage,
 *       "Dashboard": Dashboard,
 *       "Settings": Settings,
 *   }
 *   
 *   export const pagesConfig = {
 *       mainPage: "HomePage",
 *       Pages: PAGES,
 *   };
 * 
 * Example with Layout (wraps all pages):
 *
 *   import Home from './pages/Home';
 *   import Settings from './pages/Settings';
 *   import __Layout from './Layout.jsx';
 *
 *   export const PAGES = {
 *       "Home": Home,
 *       "Settings": Settings,
 *   }
 *
 *   export const pagesConfig = {
 *       mainPage: "Home",
 *       Pages: PAGES,
 *       Layout: __Layout,
 *   };
 *
 * To change the main page from HomePage to Dashboard, use find_replace:
 *   Old: mainPage: "HomePage",
 *   New: mainPage: "Dashboard",
 *
 * The mainPage value must match a key in the PAGES object exactly.
 */
import Home from './pages/Home';
import Claim from './pages/Claim';
import Inbox from './pages/Inbox';
import Settings from './pages/Settings';
import Profile from './pages/Profile';
import Analytics from './pages/Analytics';
import Teams from './pages/Teams';
import QRDesigner from './pages/QRDesigner';
import PublicProfile from './pages/PublicProfile';
import Chat from './pages/Chat';
import DropMode from './pages/DropMode';
import GroupDrop from './pages/GroupDrop';
import Automations from './pages/Automations';
import Gamification from './pages/Gamification';
import CreatorHub from './pages/CreatorHub';
import PaymentHistory from './pages/PaymentHistory';
import Contacts from './pages/Contacts';
import Stories from './pages/Stories';
import ShoutMode from './pages/ShoutMode';
import EphemeralConnections from './pages/EphemeralConnections';
import AIButler from './pages/AIButler';
import Wallet from './pages/Wallet';
import Pass from './pages/Pass';
import Devices from './pages/Devices';
import Identity from './pages/Identity';
import UniversalLoginDemo from './pages/UniversalLoginDemo';
import Deals from './pages/Deals';
import Collectibles from './pages/Collectibles';
import MeshNetwork from './pages/MeshNetwork';
import DisasterMode from './pages/DisasterMode';
import GlobalSIM from './pages/GlobalSIM';
import StudioMode from './pages/StudioMode';
import FitnessMode from './pages/FitnessMode';
import CarMode from './pages/CarMode';
import ARView from './pages/ARView';
import DAOPage from './pages/DAOPage';
import CrowdRadar from './pages/CrowdRadar';
import SwarmDecision from './pages/SwarmDecision';
import Government from './pages/Government';
import MerchantHub from './pages/MerchantHub';
import AppStore from './pages/AppStore';
import DailyLife from './pages/DailyLife';
import AIAssistant from './pages/AIAssistant';
import GlobalWallet from './pages/GlobalWallet';
import Privacy from './pages/Privacy';
import identity from './pages/identity';
import FeatureMap from './pages/FeatureMap';
import About from './pages/About';
import ProfileEditor from './pages/ProfileEditor';
import __Layout from './Layout.jsx';


export const PAGES = {
    "Home": Home,
    "Claim": Claim,
    "Inbox": Inbox,
    "Settings": Settings,
    "Profile": Profile,
    "Analytics": Analytics,
    "Teams": Teams,
    "QRDesigner": QRDesigner,
    "PublicProfile": PublicProfile,
    "Chat": Chat,
    "DropMode": DropMode,
    "GroupDrop": GroupDrop,
    "Automations": Automations,
    "Gamification": Gamification,
    "CreatorHub": CreatorHub,
    "PaymentHistory": PaymentHistory,
    "Contacts": Contacts,
    "Stories": Stories,
    "ShoutMode": ShoutMode,
    "EphemeralConnections": EphemeralConnections,
    "AIButler": AIButler,
    "Wallet": Wallet,
    "Pass": Pass,
    "Devices": Devices,
    "Identity": Identity,
    "UniversalLoginDemo": UniversalLoginDemo,
    "Deals": Deals,
    "Collectibles": Collectibles,
    "MeshNetwork": MeshNetwork,
    "DisasterMode": DisasterMode,
    "GlobalSIM": GlobalSIM,
    "StudioMode": StudioMode,
    "FitnessMode": FitnessMode,
    "CarMode": CarMode,
    "ARView": ARView,
    "DAOPage": DAOPage,
    "CrowdRadar": CrowdRadar,
    "SwarmDecision": SwarmDecision,
    "Government": Government,
    "MerchantHub": MerchantHub,
    "AppStore": AppStore,
    "DailyLife": DailyLife,
    "AIAssistant": AIAssistant,
    "GlobalWallet": GlobalWallet,
    "Privacy": Privacy,
    "identity": identity,
    "FeatureMap": FeatureMap,
    "About": About,
    "ProfileEditor": ProfileEditor,
}

export const pagesConfig = {
    mainPage: "Home",
    Pages: PAGES,
    Layout: __Layout,
};