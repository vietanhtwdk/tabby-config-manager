const path = require('path')

module.exports = {
    target: 'node',
    entry: './src/index.ts',
    output: {
        path: path.join(__dirname, 'dist'),
        filename: 'index.js',
        libraryTarget: 'commonjs2',
        pathinfo: true,
    },
    resolve: {
        extensions: ['.ts', '.js'],
    },
    externals: [
        /^(@angular|rxjs|tabby-|terminus-)/,
        'electron',
        '@ng-bootstrap/ng-bootstrap',
        'ngx-toastr',
    ],
    module: {
        rules: [
            {
                test: /\.ts$/,
                loader: 'ts-loader',
                options: {
                    transpileOnly: true,
                },
            },
            {
                test: /\.scss$/,
                use: [
                    'to-string-loader',
                    { loader: 'css-loader', options: { esModule: false } },
                    'sass-loader',
                ],
            },
            {
                test: /\.html$/,
                type: 'asset/source',
            },
            {
                test: /\.svg$/,
                use: 'raw-loader',
            },
        ],
    },
}
