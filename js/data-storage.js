(function () {
  "use strict";

  var sources = [
    {
      key: "siaplulusMateriaData",
      file: "data/materi.json",
      isValid: function (data) { return data && Array.isArray(data.subjects); }
    },
    {
      key: "siaplulusLatihanData",
      file: "data/latihan.json",
      isValid: function (data) {
        return data && Array.isArray(data.questions) && Array.isArray(data.packages);
      }
    }
  ];

  function isObject(value) {
    return value && typeof value === "object" && !Array.isArray(value);
  }

  function indexById(items) {
    var indexes = Object.create(null);
    for (var index = 0; index < items.length; index++) {
      var item = items[index];
      if (!isObject(item) || typeof item.id !== "string" ||
          Object.prototype.hasOwnProperty.call(indexes, item.id)) return null;
      indexes[item.id] = index;
    }
    return indexes;
  }

  function addMissing(local, latest) {
    if (local == null) return latest;

    if (isObject(local) && isObject(latest)) {
      Object.keys(latest).forEach(function (key) {
        if (Object.prototype.hasOwnProperty.call(local, key)) {
          local[key] = addMissing(local[key], latest[key]);
        } else {
          local[key] = latest[key];
        }
      });
      return local;
    }

    if (Array.isArray(local) && Array.isArray(latest)) {
      var localIndexes = indexById(local);
      var latestIndexes = indexById(latest);
      if (localIndexes && latestIndexes) {
        latest.forEach(function (item) {
          if (Object.prototype.hasOwnProperty.call(localIndexes, item.id)) {
            var index = localIndexes[item.id];
            local[index] = addMissing(local[index], item);
          } else {
            localIndexes[item.id] = local.length;
            local.push(item);
          }
        });
      } else if (local.every(function (item) { return !isObject(item) && !Array.isArray(item); }) &&
          latest.every(function (item) { return !isObject(item) && !Array.isArray(item); })) {
        latest.forEach(function (item, index) {
          if (index >= local.length && local.indexOf(item) === -1) local.push(item);
        });
      } else {
        latest.forEach(function (item, index) {
          if (index < local.length) local[index] = addMissing(local[index], item);
          else local.push(item);
        });
      }
    }
    return local;
  }

  window.SiapLulusData = {
    refresh: function () {
      return Promise.all(sources.map(function (source) {
        return fetch(source.file, { cache: "no-cache" })
          .then(function (response) {
            if (!response.ok) throw new Error("HTTP " + response.status + " saat memuat " + source.file);
            return response.json();
          })
          .then(function (data) {
            if (!source.isValid(data)) throw new Error("Format " + source.file + " tidak valid.");
            return { source: source, data: data };
          });
      })).then(function (items) {
        items.forEach(function (item) {
          var saved = localStorage.getItem(item.source.key);
          var local = saved === null ? null : JSON.parse(saved);
          var updated = addMissing(local, item.data);
          if (!item.source.isValid(updated)) {
            throw new Error("Format data lokal " + item.source.file + " tidak valid.");
          }
          localStorage.setItem(item.source.key, JSON.stringify(updated));
        });
      });
    }
  };
})();
