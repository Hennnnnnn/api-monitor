import {
  DynamicModule,
  Inject,
  Injectable,
  Module,
  Optional,
  OnApplicationBootstrap,
} from "@nestjs/common";
import { DiscoveryModule } from "@nestjs/core";
import { RouteDiscovery } from "./discovery";
import { createReporter } from "./reporter";
import type { ApiMonitorConfig } from "./types";

const CONFIG_TOKEN = "API_MONITORING_CONFIG";

@Injectable()
class BootstrapReporter implements OnApplicationBootstrap {
  constructor(
    private readonly discovery: RouteDiscovery,
    @Optional() @Inject(CONFIG_TOKEN) private readonly config?: ApiMonitorConfig,
  ) {}

  async onApplicationBootstrap() {
    const routes = this.discovery.discover();
    const { report } = createReporter(this.config ?? {});
    await report(routes);
  }
}

@Module({
  imports: [DiscoveryModule],
  providers: [RouteDiscovery, BootstrapReporter],
})
export class ApiMonitorModule {
  /** Config eksplisit, opsional. Tanpa ini, config dibaca dari env (API_MONITOR_KEY dst). */
  static forRoot(config: ApiMonitorConfig = {}): DynamicModule {
    return {
      module: ApiMonitorModule,
      imports: [DiscoveryModule],
      providers: [
        RouteDiscovery,
        { provide: CONFIG_TOKEN, useValue: config },
        BootstrapReporter,
      ],
    };
  }
}
