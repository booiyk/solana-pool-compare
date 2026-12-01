import {defineConfig} from '@playwright/test';
export default defineConfig({testDir:'./e2e',fullyParallel:false,workers:1,retries:0,use:{baseURL:'http://127.0.0.1:3111',headless:true,trace:'retain-on-failure'},webServer:{command:'node server.mjs',url:'http://127.0.0.1:3111',reuseExistingServer:false,env:{PORT:'3111',HOST:'127.0.0.1',DATA_PROVIDER:'geckoterminal'}},reporter:'list'});
