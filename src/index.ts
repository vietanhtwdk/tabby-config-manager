export { ConfigManagerModule } from './module'
export { ConfigManagerService, ConfigProfile } from './services/configManager.service'
export { ConfigManagerModalComponent } from './components/configManagerModal.component'
export { ConfigManagerButtonProvider } from './buttonProvider'

// Tabby's plugin loader resolves the NgModule via the default export
import { ConfigManagerModule } from './module'
export default ConfigManagerModule
