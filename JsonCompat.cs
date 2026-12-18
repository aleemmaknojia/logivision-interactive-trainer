// JsonCompat.cs - used only by the cross-platform build (.NET 8, Linux and Docker: LogiVisionClassServer.csproj).
// The Windows build (build.ps1, .NET Framework) uses System.Web.Script.Serialization.JavaScriptSerializer.
// .NET 8 has no JavaScriptSerializer, so this small stand-in gives the class server the same few calls with the same
// shapes: JSON objects become Dictionary<string, object>, arrays object[], whole numbers int (or long), other numbers
// decimal, plus string, bool and null.
#if NET
using System;
using System.Collections;
using System.Collections.Generic;
using System.Text.Encodings.Web;
using System.Text.Json;

namespace LogiVisionTrainer
{
    internal sealed class JavaScriptSerializer
    {
        private static readonly JsonSerializerOptions Opts = new JsonSerializerOptions
        {
            IncludeFields = true,
            Encoder = JavaScriptEncoder.UnsafeRelaxedJsonEscaping
        };

        public int MaxJsonLength { get; set; }   // kept for the shared source; .NET 8 has no such limit

        public string Serialize(object value)
        {
            if (value == null) return "null";
            return JsonSerializer.Serialize(Plain(value), Opts);
        }

        public object DeserializeObject(string json)
        {
            using (JsonDocument d = JsonDocument.Parse(json)) return Convert(d.RootElement);
        }

        public T Deserialize<T>(string json) where T : class
        {
            object o = DeserializeObject(json);
            T t = o as T;
            if (t == null && o != null) throw new ArgumentException("JSON value is not a " + typeof(T).Name + ".");
            return t;
        }

        // Dictionaries and lists from the server are written key by key, so an object-typed value is written as what it is.
        private static object Plain(object v)
        {
            if (v == null || v is string || v is bool || v is ValueType) return v;
            IDictionary dict = v as IDictionary;
            if (dict != null)
            {
                Dictionary<string, object> d = new Dictionary<string, object>();
                foreach (DictionaryEntry e in dict) d[e.Key.ToString()] = Plain(e.Value);
                return d;
            }
            IEnumerable list = v as IEnumerable;
            if (list != null)
            {
                List<object> l = new List<object>();
                foreach (object o in list) l.Add(Plain(o));
                return l;
            }
            return v;   // a class with public fields (e.g. ClassStore.LessonRow): IncludeFields writes them
        }

        private static object Convert(JsonElement e)
        {
            switch (e.ValueKind)
            {
                case JsonValueKind.Object:
                    Dictionary<string, object> d = new Dictionary<string, object>();
                    foreach (JsonProperty p in e.EnumerateObject()) d[p.Name] = Convert(p.Value);
                    return d;
                case JsonValueKind.Array:
                    List<object> l = new List<object>();
                    foreach (JsonElement x in e.EnumerateArray()) l.Add(Convert(x));
                    return l.ToArray();
                case JsonValueKind.String: return e.GetString();
                case JsonValueKind.True: return true;
                case JsonValueKind.False: return false;
                case JsonValueKind.Number:
                    int i; if (e.TryGetInt32(out i)) return i;
                    long n; if (e.TryGetInt64(out n)) return n;
                    decimal m; if (e.TryGetDecimal(out m)) return m;
                    return e.GetDouble();
                default: return null;
            }
        }
    }
}
#endif
