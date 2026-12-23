import { Module } from '@nestjs/common';
import { ElasticsearchModule } from '@nestjs/elasticsearch';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Module({
    imports: [
        ElasticsearchModule.registerAsync({
            imports: [ConfigModule],
            useFactory: async (configService: ConfigService) => {
                const node =
                    configService.get('ELASTICSEARCH_NODE') ||
                    'http://localhost:9200';
                const username = configService.get('ELASTICSEARCH_USERNAME');
                const password = configService.get('ELASTICSEARCH_PASSWORD');

                const config: any = {
                    node,
                };

                if (username && password) {
                    config.auth = {
                        username,
                        password,
                    };
                }

                // Bonsai/OpenSearch compatibility: disable ES8 content-type header
                config.headers = {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                };
                config.camelCase = false;
                return config;
            },
            inject: [ConfigService],
        }),
    ],
    exports: [ElasticsearchModule],
})
export class ElasticsearchConfigModule {}
