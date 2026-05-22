import { NgModule } from '@angular/core'
import { CommonModule } from '@angular/common'
import { FormsModule } from '@angular/forms'
import { NgbModule } from '@ng-bootstrap/ng-bootstrap'
import { ToolbarButtonProvider } from 'tabby-core'

import { ConfigManagerService } from './services/configManager.service'
import { ConfigManagerModalComponent } from './components/configManagerModal.component'
import { ConfigManagerButtonProvider } from './buttonProvider'

@NgModule({
    imports: [
        CommonModule,
        FormsModule,
        NgbModule,
    ],
    declarations: [
        ConfigManagerModalComponent,
    ],
    providers: [
        ConfigManagerService,
        {
            provide: ToolbarButtonProvider,
            useClass: ConfigManagerButtonProvider,
            multi: true,
        },
    ],
})
export class ConfigManagerModule { }
