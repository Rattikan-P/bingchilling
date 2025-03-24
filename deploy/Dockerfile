FROM node:18

WORKDIR /app

# Copy package.json and package-lock.json first to utilize Docker cache
COPY package*.json ./
RUN npm install

# Copy the rest of the application code
COPY . .

# Make sure uploads directory exists and has proper permissions
RUN mkdir -p public/uploads/products public/uploads/categories
RUN chmod -R 755 public

# Expose the port the app runs on
EXPOSE 3000

# Command to run the application
CMD ["node", "server.js"]