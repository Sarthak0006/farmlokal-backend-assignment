FROM node:24

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

RUN npm run build

COPY . .

EXPOSE 5173

CMD ["npm", "run", "preview", "--", "--host"]
