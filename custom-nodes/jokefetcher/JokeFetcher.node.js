// custom-nodes/random-joke/JokeFetcher.node.js

const axios = require("axios");
const moment = require("moment");

class JokeFetcher {
  constructor() {
    this.description = {
      displayName: "Random Joke",
      name: "JokeFetcher",
      group: ["transform"],
      version: 1,
      description: "Gets a random joke from the Official Joke API",
      defaults: {
        name: "Random Joke",
      },
      inputs: ["main"],
      outputs: ["main"],
      properties: [],
    };
  }

  async execute() {
    const items = this.getInputData();
    const returnData = [];

    for (let i = 0; i < items.length; i++) {
      try {
        const response = await axios.get(
          "https://official-joke-api.appspot.com/random_joke"
        );
        returnData.push({
          json: {
            setup: response.data.setup,
            joke: response.data.punchline,
            date: moment().format(),
          },
        });
      } catch (error) {
        returnData.push({
          json: {
            error: error.message,
          },
        });
      }
    }

    return this.prepareOutputData(returnData);
  }
}

module.exports = { JokeFetcher };
